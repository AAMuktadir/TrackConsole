import { NextRequest, NextResponse } from 'next/server';
import {
  buildMusicQuery,
  parseSearchResults,
  type VideoItem,
} from '@/lib/youtube';

const YT_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const MAX_QUERY_LENGTH = 120;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;

const searchCache = new Map<
  string,
  { expiresAt: number; videos: VideoItem[] }
>();
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') ?? 'unknown';
}

function checkRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const now = Date.now();
  const existing = rateLimitStore.get(ip);

  if (!existing || now > existing.resetAt) {
    rateLimitStore.set(ip, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true };
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  rateLimitStore.set(ip, existing);
  return { allowed: true };
}

function getCacheKey(rawQuery: string): string {
  return rawQuery.trim().toLowerCase().replace(/\s+/g, ' ');
}

function readFromCache(key: string): VideoItem[] | null {
  const cached = searchCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return cached.videos;
}

function writeToCache(key: string, videos: VideoItem[]): void {
  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, videos });
}

/**
 * GET /api/search?q=QUERY
 *
 * Proxies requests to the YouTube Data API v3 search endpoint.
 * The API key is stored in the YT_API_KEY environment variable and is
 * never exposed to the browser.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.`,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(limit.retryAfterSec ?? 1),
        },
      },
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim().replace(/\s+/g, ' ');

  if (!query) {
    return NextResponse.json(
      { error: "Query parameter 'q' is required." },
      { status: 400 },
    );
  }

  if (query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: 'Query is too long. Please keep it under 120 characters.' },
      { status: 400 },
    );
  }

  const cacheKey = getCacheKey(query);
  const cachedVideos = readFromCache(cacheKey);
  if (cachedVideos) {
    return NextResponse.json({ videos: cachedVideos, cached: true });
  }

  const apiKey = process.env.YT_API_KEY;
  if (!apiKey) {
    console.error('YT_API_KEY environment variable is not set.');
    return NextResponse.json(
      { error: 'Server configuration error.' },
      { status: 500 },
    );
  }

  const optimisedQuery = buildMusicQuery(query);

  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: '10',
    q: optimisedQuery,
    key: apiKey,
    videoCategoryId: '10', // Music category
    videoEmbeddable: 'true', // Only return embeddable videos
    safeSearch: 'moderate',
    fields:
      'items(id/videoId,snippet/title,snippet/channelTitle,snippet/description,snippet/thumbnails/medium/url,snippet/thumbnails/default/url)',
  });

  try {
    const response = await fetch(`${YT_SEARCH_URL}?${params.toString()}`, {
      // Cache for 60 seconds – avoids hammering the API on repeated queries
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('YouTube API error:', response.status, errorBody);

      if (response.status === 403) {
        return NextResponse.json(
          { error: 'YouTube API quota exceeded. Please try again later.' },
          { status: 429 },
        );
      }

      return NextResponse.json(
        { error: 'Failed to fetch results from YouTube.' },
        { status: 502 },
      );
    }

    const data = await response.json();
    const videos: VideoItem[] = parseSearchResults(data);
    writeToCache(cacheKey, videos);

    return NextResponse.json({ videos, cached: false });
  } catch (err) {
    console.error('Unexpected error in /api/search:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 },
    );
  }
}
