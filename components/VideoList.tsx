"use client";

import Image from "next/image";
import type { VideoItem } from "@/lib/youtube";

interface VideoListProps {
  videos: VideoItem[];
  currentId: string | null;
  playlist: VideoItem[];
  onSelect: (video: VideoItem) => void;
  onAddToPlaylist: (video: VideoItem) => void;
  onRemoveFromPlaylist: (id: string) => void;
}

export default function VideoList({
  videos,
  currentId,
  playlist,
  onSelect,
  onAddToPlaylist,
  onRemoveFromPlaylist,
}: VideoListProps) {
  if (videos.length === 0) {
    return (
      <p className="text-gray-500 text-sm text-center py-8">
        No results found. Try a different search.
      </p>
    );
  }

  const playlistIds = new Set(playlist.map((v) => v.id));

  return (
    <ul className="space-y-1">
      {videos.map((video, index) => {
        const isActive = video.id === currentId;
        const inPlaylist = playlistIds.has(video.id);

        return (
          <li key={video.id}>
            <div
              className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer group transition-colors ${
                isActive
                  ? "bg-red-900/30 border border-red-700/40"
                  : "hover:bg-gray-800/60"
              }`}
              onClick={() => onSelect(video)}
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
                  src={video.thumbnail}
                  alt={video.title}
                  fill
                  sizes="56px"
                  className="object-cover"
                  unoptimized
                />
              </div>

              {/* Title & channel */}
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    isActive ? "text-red-400" : "text-gray-100"
                  }`}
                >
                  {video.title}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {video.channelTitle}
                </p>
              </div>

              {/* Playlist toggle */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  inPlaylist
                    ? onRemoveFromPlaylist(video.id)
                    : onAddToPlaylist(video);
                }}
                title={inPlaylist ? "Remove from playlist" : "Add to playlist"}
                className={`shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-sm transition-colors ${
                  inPlaylist
                    ? "text-red-400 hover:text-red-300"
                    : "text-gray-600 hover:text-gray-300"
                }`}
              >
                {inPlaylist ? "★" : "☆"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
