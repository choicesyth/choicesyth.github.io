#!/usr/bin/env node
/**
 * Fetches the public YouTube Atom RSS feed for @ChoicesYth
 * and merges it into data/videos.json for the static PWA.
 *
 * YouTube's RSS feed only returns the 15 most recent uploads, so this
 * script merges new/updated entries into the existing file (deduped by
 * video id) instead of replacing it. Older videos are kept.
 *
 * Zero external dependencies — runs on Node 18+.
 */

import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANNEL_ID = 'UCH7S3UcQNMgNnj2b16xqqVA';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_FILE = resolve(__dirname, '../data/videos.json');

function decodeXmlEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function getTag(block, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`));
  return match ? decodeXmlEntities(match[1].trim()) : '';
}

function getAttr(block, tag, attr) {
  const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escapedTag}[^>]*\\b${attr}="([^"]*)"`));
  return match ? decodeXmlEntities(match[1]) : '';
}

function loadExisting() {
  if (!existsSync(OUT_FILE)) return null;
  try {
    const parsed = JSON.parse(readFileSync(OUT_FILE, 'utf8'));
    if (parsed && Array.isArray(parsed.videos)) return parsed;
    return null;
  } catch {
    return null;
  }
}

function hasValue(val) {
  return val !== undefined && val !== null && val !== '';
}

function mergeVideos(existingVideos, feedVideos) {
  const byId = new Map();
  for (const video of existingVideos || []) {
    if (video && hasValue(video.id)) byId.set(video.id, { ...video });
  }
  for (const incoming of feedVideos) {
    if (!hasValue(incoming.id)) continue;
    const prev = byId.get(incoming.id);
    if (!prev) {
      byId.set(incoming.id, { ...incoming });
      continue;
    }
    const merged = { ...prev };
    for (const [key, val] of Object.entries(incoming)) {
      if (hasValue(val)) merged[key] = val;
    }
    byId.set(incoming.id, merged);
  }
  return [...byId.values()].sort((a, b) => {
    const ta = Date.parse(a.published || '') || 0;
    const tb = Date.parse(b.published || '') || 0;
    return tb - ta;
  });
}

async function main() {
  const res = await fetch(FEED_URL, {
    headers: { 'User-Agent': 'ChoicesAppFeedFetcher/1.0' }
  });
  if (!res.ok) {
    throw new Error(`YouTube RSS fetch failed: ${res.status} ${res.statusText}`);
  }
  const xml = await res.text();
  const entryMatches = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];

  const feedVideos = entryMatches.map((m) => {
    const entry = m[1];
    const videoId = getTag(entry, 'yt:videoId');
    const title = getTag(entry, 'title');
    const published = getTag(entry, 'published');
    const updated = getTag(entry, 'updated');
    const link = getAttr(entry, 'link', 'href') || `https://www.youtube.com/watch?v=${videoId}`;
    const thumbnail = getAttr(entry, 'media:thumbnail', 'url') || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    const description = getTag(entry, 'media:description');
    const isShort =
      /#shorts\b/i.test(title) ||
      /#shorts\b/i.test(description) ||
      link.includes('/shorts/');

    return {
      id: videoId,
      title,
      published,
      updated,
      url: link,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      thumbnail,
      description,
      category: isShort ? 'short' : 'episode'
    };
  });

  const existing = loadExisting();
  const videos = mergeVideos(existing?.videos, feedVideos);

  const payload = {
    channelTitle: getTag(xml, 'title') || existing?.channelTitle || 'Choices with Jeff Watters',
    channelId: CHANNEL_ID,
    channelHandle: '@ChoicesYth',
    channelUrl: 'https://www.youtube.com/@ChoicesYth',
    feedUrl: FEED_URL,
    fetchedAt: new Date().toISOString(),
    videos
  };

  mkdirSync(dirname(OUT_FILE), { recursive: true });
  writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${videos.length} videos to ${OUT_FILE} (feed returned ${feedVideos.length})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
