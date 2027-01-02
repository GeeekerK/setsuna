// Build-time mirror of already selected, publicly hosted project images.
// No third-party source-page scraping and no repository-tracked image copies.
import { mkdir, readdir, readFile, rm, mkdtemp, rename, writeFile } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { HOSTABLE_STATUSES, personSchema } from '../src/lib/schema.mjs';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WIDTHS = [480, 960, 1440];
const IMAGE_KINDS = new Set(['portrait', 'still', 'poster', 'scan']);
const KEY_PATTERN = /^people\/[a-z0-9-]+\/[a-z0-9-]+-\{w\}\.webp$/;

export function collectR2Images(people) {
  const items = new Map();
  for (const person of people) {
    for (const media of person.media) {
      if (!IMAGE_KINDS.has(media.kind) || !HOSTABLE_STATUSES.includes(media.license.status)
        || !media.r2Key || media.localKey) continue;
      // Schema and ownership check: mirror only exact paths already present in this collection.
      if (!KEY_PATTERN.test(media.r2Key) || !media.r2Key.startsWith(`people/${person.slug}/`)) {
        throw new Error(`Invalid R2 path for ${person.slug}: ${media.r2Key}`);
      }
      for (const width of WIDTHS) {
        const key = media.r2Key.replace('{w}', String(width));
        items.set(key, { key, width });
      }
    }
  }
  return [...items.values()];
}

async function loadPeople(root) {
  const peopleDir = join(root, 'src', 'data', 'people');
  const files = (await readdir(peopleDir)).filter(file => file.endsWith('.json')).sort();
  return Promise.all(files.map(async file => personSchema.parse(
    JSON.parse(await readFile(join(peopleDir, file), 'utf8')),
  )));
}

function validatedBase(value) {
  const base = new URL(value);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new Error('PUBLIC_MEDIA_BASE_URL must be a public HTTPS base URL without credentials or query parameters');
  }
  return base.href.replace(/\/+$/, '');
}

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function fetchImage(item, base, fetchImpl, attempts, wait, timeoutMs) {
  let lastError;
  const url = `${base}/${item.key}`;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetchImpl(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { Accept: 'image/webp' },
      });
      // If an existing R2 asset has been deliberately deleted, do not resurrect it.
      if (response.status === 404 || response.status === 410) return null;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const length = Number(response.headers.get('content-length') || 0);
      if (length > 10 * 1024 * 1024) throw new Error('image exceeds 10 MiB limit');
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 10 * 1024 * 1024) throw new Error('image exceeds 10 MiB limit');
      const meta = await sharp(bytes).metadata();
      if (meta.format !== 'webp' || meta.width !== item.width || !meta.height) {
        throw new Error(`expected valid WebP width ${item.width}, got ${meta.format} ${meta.width}×${meta.height}`);
      }
      return bytes;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await wait(attempt * 1000);
    }
  }
  throw new Error(`Unable to synchronize ${item.key}: ${lastError?.message || lastError}`);
}

export async function prepareMediaCache({
  root = DEFAULT_ROOT,
  baseUrl = process.env.PUBLIC_MEDIA_BASE_URL || '',
  enabled = process.env.PUBLIC_MEDIA_MIRROR !== '0',
  fetchImpl = fetch,
  logger = { info: console.info, warn: console.warn },
  concurrency = 3,
  attempts = 3,
  wait = pause,
  timeoutMs = 20000,
  people,
} = {}) {
  const publicDir = join(root, 'public');
  const cacheDir = join(publicDir, 'media-cache');

  // Every build starts with a clean cache, so unused/withdrawn images cannot survive a rebuild.
  await rm(cacheDir, { recursive: true, force: true });
  if (!enabled || !baseUrl.trim()) {
    logger.info('Same-origin media mirror skipped (no R2 base URL or mirror disabled).');
    return { copied: 0, missing: 0, bytes: 0 };
  }

  const base = validatedBase(baseUrl);
  const objects = collectR2Images(people ?? await loadPeople(root));
  await mkdir(publicDir, { recursive: true });
  const temp = await mkdtemp(join(root, '.media-cache-tmp-'));
  let next = 0;
  let copied = 0;
  let bytes = 0;
  const missing = [];
  const errors = [];

  const worker = async () => {
    while (next < objects.length) {
      const item = objects[next++];
      try {
        const image = await fetchImage(item, base, fetchImpl, attempts, wait, timeoutMs);
        if (!image) {
          missing.push(item.key);
          continue;
        }
        const target = join(temp, item.key);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, image);
        copied++;
        bytes += image.length;
      } catch (error) {
        errors.push(error.message);
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), objects.length) }, worker));
    if (errors.length) {
      // Do not publish a new build after a transient source failure.
      throw new Error(`Media mirror failed; no new cache published:\n${errors.join('\n')}`);
    }
    if (missing.length) {
      logger.warn(`R2 assets absent (not copied): ${missing.join(', ')}`);
    }
    await rename(temp, cacheDir);
    logger.info(`Same-origin media mirror: ${copied}/${objects.length} files, ${(bytes / 1024 / 1024).toFixed(2)} MiB; ${missing.length} absent.`);
    return { copied, missing: missing.length, bytes };
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
