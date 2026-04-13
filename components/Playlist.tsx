"use client";

import Image from "next/image";
import type { VideoItem } from "@/lib/youtube";

interface PlaylistProps {
  playlist: VideoItem[];
  currentId: string | null;
  onSelect: (video: VideoItem) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export default function Playlist({
  playlist,
  currentId,
  onSelect,
  onRemove,
  onClear,
}: PlaylistProps) {
  if (playlist.length === 0) {
    return (
      <div className="text-center py-6 text-gray-600 text-sm">
        <p>Your playlist is empty.</p>
        <p className="text-xs mt-1">Star tracks to add them here.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500 uppercase tracking-wider">
          {playlist.length} {playlist.length === 1 ? "track" : "tracks"}
        </span>
        <button
          onClick={onClear}
          className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
        >
          Clear all
        </button>
      </div>

      <ul className="space-y-1">
        {playlist.map((video) => {
          const isActive = video.id === currentId;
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
                {/* Thumbnail */}
                <div className="relative w-10 h-7 rounded overflow-hidden shrink-0">
                  <Image
                    src={video.thumbnail}
                    alt={video.title}
                    fill
                    sizes="40px"
                    className="object-cover"
                    unoptimized
                  />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-xs font-medium truncate ${
                      isActive ? "text-red-400" : "text-gray-200"
                    }`}
                  >
                    {video.title}
                  </p>
                  <p className="text-xs text-gray-600 truncate">
                    {video.channelTitle}
                  </p>
                </div>

                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(video.id);
                  }}
                  title="Remove from playlist"
                  className="shrink-0 text-gray-700 hover:text-red-400 text-xs transition-colors px-1"
                >
                  ✕
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
