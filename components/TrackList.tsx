'use client';

import Image from 'next/image';
import type { MusicTrack } from '@/lib/providers/types';
import { SOURCE_LABELS } from '@/lib/providers/labels';

interface TrackListProps {
  tracks: MusicTrack[];
  currentId: string | null;
  playlist: MusicTrack[];
  onSelect: (track: MusicTrack) => void;
  onAddToPlaylist: (track: MusicTrack) => void;
  onRemoveFromPlaylist: (id: string) => void;
}

const SOURCE_BADGE: Record<string, string> = {
  youtube: 'bg-red-900/40 text-red-400 border-red-700/40',
  deezer: 'bg-purple-900/40 text-purple-400 border-purple-700/40',
  jamendo: 'bg-green-900/40 text-green-400 border-green-700/40',
};

export default function TrackList({
  tracks,
  currentId,
  playlist,
  onSelect,
  onAddToPlaylist,
  onRemoveFromPlaylist,
}: TrackListProps) {
  if (tracks.length === 0) {
    return (
      <p className="text-gray-500 text-sm text-center py-8">
        No results found. Try a different search.
      </p>
    );
  }

  const playlistIds = new Set(playlist.map((t) => t.id));

  return (
    <ul className="space-y-1">
      {tracks.map((track, index) => {
        const isActive = track.id === currentId;
        const inPlaylist = playlistIds.has(track.id);
        const badgeColor = SOURCE_BADGE[track.source] ?? 'bg-gray-800 text-gray-400';
        const sourceLabel = SOURCE_LABELS[track.source] ?? track.source;

        return (
          <li key={track.id}>
            <div
              className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer group transition-colors ${
                isActive
                  ? 'bg-red-900/30 border border-red-700/40'
                  : 'hover:bg-gray-800/60'
              }`}
              onClick={() => onSelect(track)}
            >
              {/* Track number / playing indicator */}
              <div className="w-5 text-center shrink-0">
                {isActive ? (
                  <span className="text-red-400">▶</span>
                ) : (
                  <span className="text-gray-600 text-xs group-hover:hidden">
                    {index + 1}
                  </span>
                )}
                {!isActive && (
                  <span className="text-gray-300 text-xs hidden group-hover:block">
                    ▶
                  </span>
                )}
              </div>

              {/* Thumbnail */}
              <div className="relative w-14 h-10 rounded overflow-hidden shrink-0">
                <Image
                  src={track.thumbnail}
                  alt={track.title}
                  fill
                  sizes="56px"
                  className="object-cover"
                  unoptimized
                />
              </div>

              {/* Title, artist & source */}
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    isActive ? 'text-red-400' : 'text-gray-100'
                  }`}
                >
                  {track.title}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="text-xs text-gray-500 truncate">{track.artist}</p>
                  <span
                    className={`shrink-0 text-[9px] font-medium px-1 py-0.5 rounded border ${badgeColor}`}
                  >
                    {sourceLabel}
                  </span>
                </div>
              </div>

              {/* Playlist toggle */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  inPlaylist
                    ? onRemoveFromPlaylist(track.id)
                    : onAddToPlaylist(track);
                }}
                title={inPlaylist ? 'Remove from playlist' : 'Add to playlist'}
                className={`shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-sm transition-colors ${
                  inPlaylist
                    ? 'text-red-400 hover:text-red-300'
                    : 'text-gray-600 hover:text-gray-300'
                }`}
              >
                {inPlaylist ? '★' : '☆'}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
