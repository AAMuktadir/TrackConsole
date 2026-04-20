/**
 * Jamendo provider adapter.
 * Uses the Jamendo API v3 to search Creative Commons–licensed music.
 * Requires the JAMENDO_CLIENT_ID environment variable.
 */

import type { MusicProvider, MusicTrack } from './types';

const JAMENDO_SEARCH_URL = 'https://api.jamendo.com/v3.0/tracks';

interface JamendoTrack {
  id: string;
  name: string;
  artist_name: string;
  image: string;
  audio: string; // direct MP3 stream URL
  duration: number;
}

interface JamendoSearchResponse {
  results?: JamendoTrack[];
  headers?: { status: string; error_string?: string };
}

export class JamendoProvider implements MusicProvider {
  readonly name = 'jamendo' as const;

  async search(query: string): Promise<MusicTrack[]> {
    const clientId = process.env.JAMENDO_CLIENT_ID;
    if (!clientId) throw new Error('JAMENDO_CLIENT_ID is not configured');

    const params = new URLSearchParams({
      client_id: clientId,
      search: query,
      limit: '10',
      audioformat: 'mp32',
      format: 'json',
    });

    const response = await fetch(`${JAMENDO_SEARCH_URL}?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`Jamendo API returned HTTP ${response.status}`);
    }

    const data: JamendoSearchResponse = await response.json();

    if (data.headers?.status === 'error') {
      throw new Error(`Jamendo API error: ${data.headers.error_string ?? 'unknown'}`);
    }

    return (data.results ?? [])
      .filter((track) => Boolean(track.audio))
      .map((track) => ({
        id: `jamendo-${track.id}`,
        source: 'jamendo' as const,
        title: track.name,
        artist: track.artist_name,
        thumbnail: track.image,
        duration: track.duration,
        audioUrl: track.audio,
      }));
  }
}
