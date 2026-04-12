/**
 * YouTube Data API v3 helper types and utilities.
 * All API calls are made server-side to keep the API key secret.
 */

export interface VideoItem {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  description: string;
}

export interface YouTubeSearchResponse {
  items: YouTubeRawItem[];
  nextPageToken?: string;
}

interface YouTubeRawItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    description: string;
    thumbnails: {
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

/** Keywords used to filter out non-music content */
const BLOCKED_KEYWORDS = [
  "interview",
  "podcast",
  "reaction",
  "commentary",
  "review",
  "live stream",
  "livestream",
  "premiere",
  "talk show",
  "debate",
];

/**
 * Append music-optimisation suffix to a raw search query so YouTube
 * surfaces audio / official-audio results first.
 */
export function buildMusicQuery(query: string): string {
  const lower = query.toLowerCase();
  const alreadyOptimised =
    lower.includes("official audio") ||
    lower.includes("topic") ||
    lower.includes("lyrics") ||
    lower.includes("audio");

  return alreadyOptimised ? query : `${query} official audio`;
}

/**
 * Return true if the video title / description looks like non-music content
 * (live show, interview, podcast, etc.) that should be filtered out.
 */
export function isBlockedVideo(item: VideoItem): boolean {
  const haystack = `${item.title} ${item.description}`.toLowerCase();
  return BLOCKED_KEYWORDS.some((kw) => haystack.includes(kw));
}

/**
 * Parse the raw YouTube API response into a clean VideoItem array,
 * excluding blocked content.
 */
export function parseSearchResults(data: YouTubeSearchResponse): VideoItem[] {
  return data.items
    .filter((item) => item.id?.videoId)
    .map((item) => ({
      id: item.id.videoId,
      title: decodeHTMLEntities(item.snippet.title),
      channelTitle: item.snippet.channelTitle,
      thumbnail:
        item.snippet.thumbnails?.medium?.url ||
        item.snippet.thumbnails?.default?.url ||
        `https://i.ytimg.com/vi/${item.id.videoId}/mqdefault.jpg`,
      description: item.snippet.description ?? "",
    }))
    .filter((video) => !isBlockedVideo(video));
}

/** Simple HTML entity decoder for titles returned by the API */
function decodeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}
