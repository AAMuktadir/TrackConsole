/**
 * Shared types for the multi-source music provider system.
 */

export type SourceType = 'youtube' | 'jamendo' | 'deezer';

/**
 * A unified track representation returned by all MusicProvider adapters.
 * - YouTube tracks: played via iframe embed (audioUrl is undefined)
 * - Jamendo / Deezer tracks: played via HTML5 <audio> (audioUrl is set)
 */
export interface MusicTrack {
  /** Provider-unique track identifier */
  id: string;
  /** Which provider this track came from */
  source: SourceType;
  title: string;
  /** Artist or channel name */
  artist: string;
  /** Album art / thumbnail URL */
  thumbnail: string;
  /** Track duration in seconds (optional) */
  duration?: number;
  /**
   * Direct audio URL used by non-YouTube providers.
   * Undefined for YouTube tracks – use the iframe embed instead.
   */
  audioUrl?: string;
}

/** Implemented by every provider adapter */
export interface MusicProvider {
  readonly name: SourceType;
  search(query: string): Promise<MusicTrack[]>;
}
