import { NextRequest, NextResponse } from 'next/server';
import { searchAllProviders, type MusicTrack } from '@/lib/providers';

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const MAX_QUERY_LENGTH = 120;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;

const searchCache = new Map<
  string,
  { expiresAt: number; tracks: MusicTrack[] }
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

function readFromCache(key: string): MusicTrack[] | null {
  const cached = searchCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return cached.tracks;
}

function writeToCache(key: string, tracks: MusicTrack[]): void {
  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, tracks });
}

/**
 * GET /api/search?q=QUERY
 *
 * Searches all configured music providers in parallel and returns the
 * merged results. Individual provider failures are non-fatal – the route
 * returns whatever tracks were successfully retrieved.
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
  const cachedTracks = readFromCache(cacheKey);
  if (cachedTracks) {
    return NextResponse.json({ tracks: cachedTracks, cached: true });
  }

  try {
    const { tracks, sources, errors } = await searchAllProviders(query);

    if (tracks.length === 0) {
      // All providers failed or returned nothing
      const detail = errors.length ? errors[0] : 'No results found.';
      return NextResponse.json({ error: detail }, { status: 502 });
    }

    writeToCache(cacheKey, tracks);
    return NextResponse.json({ tracks, sources, cached: false });
  } catch (err) {
    console.error('Unexpected error in /api/search:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 },
    );
  }
}
