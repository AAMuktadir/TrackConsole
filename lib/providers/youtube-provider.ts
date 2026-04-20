/**
 * YouTube provider adapter.
 * Uses YouTube Data API v3 (server-side only – requires YT_API_KEY).
 */

import { buildMusicQuery, parseSearchResults } from '@/lib/youtube';
import type { MusicProvider, MusicTrack } from './types';

const YT_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';

export class YouTubeProvider implements MusicProvider {
  readonly name = 'youtube' as const;

  async search(query: string): Promise<MusicTrack[]> {
    const apiKey = process.env.YT_API_KEY;
    if (!apiKey) throw new Error('YT_API_KEY is not configured');

    const optimisedQuery = buildMusicQuery(query);

    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      maxResults: '10',
      q: optimisedQuery,
      key: apiKey,
      videoCategoryId: '10', // Music
      videoEmbeddable: 'true',
      safeSearch: 'moderate',
      fields:
        'items(id/videoId,snippet/title,snippet/channelTitle,snippet/description,snippet/thumbnails/medium/url,snippet/thumbnails/default/url)',
    });

    const response = await fetch(`${YT_SEARCH_URL}?${params.toString()}`, {
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      if (response.status === 403) throw new Error('YouTube API quota exceeded');
      throw new Error(`YouTube API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const videos = parseSearchResults(data);

    return videos.map((v) => ({
      id: v.id,
      source: 'youtube' as const,
      title: v.title,
      artist: v.channelTitle,
      thumbnail: v.thumbnail,
    }));
  }
}
