import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readdir, rm, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { collectR2Images, prepareMediaCache } from './prepare-media-cache.mjs';

const media = (slug, id, status = 'archival', extra = {}) => ({
  id, kind: 'portrait', r2Key: `people/${slug}/${id}-{w}.webp`,
  license: { status }, ...extra,
});
const person = { slug: 'example', media: [
  media('example', 'cover'),
  media('example', 'local', 'cleared', { localKey: 'people/example/local.webp' }),
  media('example', 'reference', 'reference-only'),
  media('example', 'music', 'archival', { kind: 'audio' }),
] };
const quiet = { info() {}, warn() {} };
const baseUrl = 'https://example.test/media';
const cachePath = root => join(root, 'public', 'media-cache');
const fixture = async width => sharp({ create: { width, height: 2, channels: 3, background: '#765432' } }).webp().toBuffer();
const widths = [480, 960, 1440];
async function setup(t) {
  const root = await mkdtemp(join(tmpdir(), 'setsuna-media-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(cachePath(root), { recursive: true });
  await writeFile(join(cachePath(root), 'stale.webp'), 'old');
  return root;
}
const config = root => ({ root, people: [person], baseUrl, logger: quiet, wait: async () => {} });
function widthFrom(url) { return Number(url.match(/-(\d+)\.webp$/)[1]); }

test('select only configured image keys, not local, pending, reference or audio', () => {
  assert.deepEqual(collectR2Images([person]).map(x => x.width), widths);
  assert.throws(() => collectR2Images([{ slug: 'example', media: [media('other', 'cover')] }]), /Invalid R2 path/);
});
test('copy three original WebPs and remove stale cache', async t => {
  const root = await setup(t);
  const calls = [];
  const result = await prepareMediaCache({
    ...config(root), fetchImpl: async url => {
      calls.push(url);
      return new Response(await fixture(widthFrom(url)));
    },
  });
  assert.equal(result.copied, 3);
  assert.equal(result.missing, 0);
  assert(calls.every(url => url.startsWith(baseUrl + '/people/example/cover-')));
  assert.deepEqual((await readdir(join(cachePath(root), 'people', 'example'))).sort(), widths.map(w => `cover-${w}.webp`).sort());
  await assert.rejects(access(join(cachePath(root), 'stale.webp')));
});
test('a removed R2 file is not restored and formats not present are omitted', async t => {
  const root = await setup(t);
  const result = await prepareMediaCache({
    ...config(root),
    fetchImpl: async url => widthFrom(url) === 960 ? new Response(null, { status: 404 }) : new Response(await fixture(widthFrom(url))),
  });
  assert.equal(result.copied, 2);
  assert.equal(result.missing, 1);
  await assert.rejects(access(join(cachePath(root), 'people', 'example', 'cover-960.webp')));
});
test('retry transient response; never write HTML or incorrectly sized files', async t => {
  const root = await setup(t);
  const calls = new Map();
  const result = await prepareMediaCache({
    ...config(root),
    fetchImpl: async url => {
      const n = (calls.get(url) || 0) + 1;
      calls.set(url, n);
      return n === 1 ? new Response('temporary', { status: 503 }) : new Response(await fixture(widthFrom(url)));
    },
  });
  assert.equal(result.copied, 3);
  assert([...calls.values()].every(n => n === 2));
  await assert.rejects(prepareMediaCache({
    ...config(root), attempts: 1, fetchImpl: async () => new Response('<html>forbidden</html>'),
  }), /Media mirror failed/);
  await assert.rejects(access(cachePath(root)));
  await assert.rejects(prepareMediaCache({
    ...config(root), attempts: 1, fetchImpl: async () => new Response(await fixture(123)),
  }), /expected valid WebP width/);
});
test('opt-out clears existing cache without network requests', async t => {
  const root = await setup(t);
  const result = await prepareMediaCache({ ...config(root), enabled: false, fetchImpl: async () => { throw new Error('unexpected fetch'); } });
  assert.deepEqual(result, { copied: 0, missing: 0, bytes: 0 });
  await assert.rejects(access(cachePath(root)));
});
