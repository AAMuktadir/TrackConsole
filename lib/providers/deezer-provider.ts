/**
 * Deezer provider adapter.
 * Uses the public Deezer API – no API key required.
 * Returns 30-second MP3 preview clips via the `preview` field.
 */

import type { MusicProvider, MusicTrack } from './types';

const DEEZER_SEARCH_URL = 'https://api.deezer.com/search';

interface DeezerTrack {
  id: number;
  title: string;
  duration: number;
  preview: string; // 30 s MP3 URL
  artist: { name: string };
  album: { cover_medium: string };
}

interface DeezerSearchResponse {
  data?: DeezerTrack[];
  error?: { type: string; message: string; code: number };
}

export class DeezerProvider implements MusicProvider {
  readonly name = 'deezer' as const;

  async search(query: string): Promise<MusicTrack[]> {
    const params = new URLSearchParams({ q: query, limit: '10' });
    const response = await fetch(`${DEEZER_SEARCH_URL}?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`Deezer API returned HTTP ${response.status}`);
    }

    const data: DeezerSearchResponse = await response.json();

    if (data.error) {
      throw new Error(`Deezer API error: ${data.error.message}`);
    }

    return (data.data ?? [])
      .filter((track) => Boolean(track.preview))
      .map((track) => ({
        id: `deezer-${track.id}`,
        source: 'deezer' as const,
        title: track.title,
        artist: track.artist.name,
        thumbnail: track.album.cover_medium,
        duration: track.duration,
        audioUrl: track.preview,
      }));
  }
}
