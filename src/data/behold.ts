import { useEffect, useState } from 'react';

// ============================================================
// Behold Instagram feed — CONFIG
// Connected 26 Dec 2026: Behold account under
// sakitopia.co@gmail.com (free plan), @sakitopia as a Basic
// source. Feed: https://feeds.behold.so/RBcIMqLTWNnisb3unQEY
// This powers the auto-updating Instagram posts in the
// Content Creation folder (latest 6) and About (latest 3).
// If the fetch fails, components keep their static fallback.
// ============================================================
export const BEHOLD_FEED_ID = 'RBcIMqLTWNnisb3unQEY';

export interface BeholdPost {
  id: string;
  timestamp?: string;
  permalink: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | string;
  isReel?: boolean;
  mediaUrl?: string;
  thumbnailUrl?: string;
  sizes?: {
    small?: { mediaUrl?: string; width?: number; height?: number };
    medium?: { mediaUrl?: string; width?: number; height?: number };
    large?: { mediaUrl?: string; width?: number; height?: number };
    full?: { mediaUrl?: string; width?: number; height?: number };
  };
  caption?: string;
  prunedCaption?: string;
  altText?: string;
  likeCount?: number;
  commentsCount?: number;
  colorPalette?: unknown;
  children?: unknown[];
}

export interface BeholdFeed {
  username?: string;
  biography?: string;
  profilePictureUrl?: string;
  website?: string;
  followersCount?: number;
  followsCount?: number;
  posts: BeholdPost[];
}

export type BeholdStatus = 'idle' | 'loading' | 'ready' | 'error';

const CACHE_KEY = 'behold-feed-v1';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour — new posts/followers/avatar show up automatically within the hour; free plan counts each feed request as a view, so don't go much lower

let feedPromise: Promise<BeholdFeed | null> | null = null;

function readCache(): BeholdFeed | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { feedId?: string; ts?: number; data?: BeholdFeed };
    if (parsed.feedId !== BEHOLD_FEED_ID || !parsed.ts || Date.now() - parsed.ts > CACHE_TTL_MS) {
      return null;
    }
    return parsed.data && Array.isArray(parsed.data.posts) ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeCache(data: BeholdFeed) {
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ feedId: BEHOLD_FEED_ID, ts: Date.now(), data })
    );
  } catch {
    // Storage full/blocked — the in-memory promise still dedupes this session.
  }
}

function loadFeed(): Promise<BeholdFeed | null> {
  if (!BEHOLD_FEED_ID) return Promise.resolve(null);
  if (feedPromise) return feedPromise;

  const cached = readCache();
  if (cached) {
    feedPromise = Promise.resolve(cached);
    return feedPromise;
  }

  feedPromise = fetch(`https://feeds.behold.so/${encodeURIComponent(BEHOLD_FEED_ID)}`)
    .then((res) => {
      if (!res.ok) throw new Error(`Behold feed ${res.status}`);
      return res.json() as Promise<BeholdFeed>;
    })
    .then((data) => {
      if (!data || !Array.isArray(data.posts)) return null;
      const feed: BeholdFeed = { ...data, posts: data.posts.filter((p) => p && p.permalink) };
      writeCache(feed);
      return feed;
    })
    .catch(() => null);

  return feedPromise;
}

/**
 * Shared Behold feed state. Both placements (Content Creation folder,
 * About strip) call this; the module-level promise + sessionStorage
 * cache mean the feed endpoint is hit at most once per session
 * (and at most once per hour across reloads in the same tab session).
 */
export function useBeholdFeed(enabled = true): { feed: BeholdFeed | null; status: BeholdStatus } {
  const [feed, setFeed] = useState<BeholdFeed | null>(null);
  const [status, setStatus] = useState<BeholdStatus>('idle');

  useEffect(() => {
    if (!BEHOLD_FEED_ID || !enabled) return;
    setStatus((prev) => (prev === 'ready' ? prev : 'loading'));
    let alive = true;
    loadFeed().then((data) => {
      if (!alive) return;
      if (data && data.posts.length > 0) {
        setFeed(data);
        setStatus('ready');
      } else {
        setStatus('error');
      }
    });
    return () => {
      alive = false;
    };
  }, [enabled]);

  return { feed, status };
}

export function postThumbnail(post: BeholdPost): string | undefined {
  return (
    post.sizes?.medium?.mediaUrl ||
    post.thumbnailUrl ||
    post.sizes?.small?.mediaUrl ||
    post.sizes?.large?.mediaUrl ||
    post.mediaUrl
  );
}

export function postPlaceholderColor(post: BeholdPost): string | undefined {
  const palette = post.colorPalette as
    | { dominant?: string | { hex?: string }; vibrant?: string | { hex?: string } }
    | string[]
    | undefined;
  if (!palette) return undefined;
  if (Array.isArray(palette)) return typeof palette[0] === 'string' ? palette[0] : undefined;
  const dominant = palette.dominant ?? palette.vibrant;
  if (typeof dominant === 'string') {
    // Behold returns RGB triplets like "212,220,140"
    return /^\d+\s*,\s*\d+\s*,\s*\d+$/.test(dominant) ? `rgb(${dominant})` : dominant;
  }
  return dominant?.hex;
}

export function formatFollowers(count?: number): string | null {
  if (!count || !Number.isFinite(count) || count <= 0) return null;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(count);
}
