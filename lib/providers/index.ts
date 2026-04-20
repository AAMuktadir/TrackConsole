/**
 * Multi-source music provider aggregator.
 *
 * Runs all configured providers in parallel (Promise.allSettled) so that
 * a failure in one never blocks the others (graceful fallback).
 *
 * Provider priority / order:
 *   1. YouTube  – primary (requires YT_API_KEY)
 *   2. Deezer   – 30 s previews, no API key needed
 *   3. Jamendo  – full Creative Commons tracks (requires JAMENDO_CLIENT_ID)
 */

import { YouTubeProvider } from './youtube-provider';
import { DeezerProvider } from './deezer-provider';
import { JamendoProvider } from './jamendo-provider';
import type { MusicTrack, SourceType } from './types';

export type { MusicTrack, MusicProvider, SourceType } from './types';

const providers = [
  new YouTubeProvider(),
  new DeezerProvider(),
  new JamendoProvider(),
];

export interface SearchResult {
  tracks: MusicTrack[];
  /** Providers that returned at least one result */
  sources: SourceType[];
  /** Non-fatal error messages from providers that failed */
  errors: string[];
}

/**
 * Search all providers in parallel and merge results.
 * Results from each provider are appended in provider order so the list
 * is naturally grouped by source.
 */
export async function searchAllProviders(query: string): Promise<SearchResult> {
  const settled = await Promise.allSettled(
    providers.map((p) =>
      p.search(query).then((tracks) => ({ source: p.name, tracks })),
    ),
  );

  const tracks: MusicTrack[] = [];
  const sources: SourceType[] = [];
  const errors: string[] = [];

  for (const result of settled) {
    if (result.status === 'fulfilled') {
      tracks.push(...result.value.tracks);
      if (result.value.tracks.length > 0) {
        sources.push(result.value.source);
      }
    } else {
      const msg =
        result.reason instanceof Error
          ? result.reason.message
          : String(result.reason);
      errors.push(msg);
      console.warn('[MusicProvider] provider failed:', msg);
    }
  }

  return { tracks, sources, errors };
}
