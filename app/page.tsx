'use client';

import { useState, useCallback, useEffect } from 'react';
import SearchBar from '@/components/SearchBar';
import VideoList from '@/components/VideoList';
import Player from '@/components/Player';
import Playlist from '@/components/Playlist';
import type { VideoItem } from '@/lib/youtube';

const PLAYLIST_KEY = 'trackconsole_playlist';

type Tab = 'results' | 'playlist';

export default function HomePage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [currentVideo, setCurrentVideo] = useState<VideoItem | null>(null);
  const [playlist, setPlaylist] = useState<VideoItem[]>([]);
  const [isPlayerPlaying, setIsPlayerPlaying] = useState(false);
  const [volume, setVolume] = useState(60);
  const [shuffle, setShuffle] = useState(false);
  const [loop, setLoop] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('results');

  // Load playlist from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PLAYLIST_KEY);
      if (stored) setPlaylist(JSON.parse(stored) as VideoItem[]);
    } catch {
      // ignore
    }
  }, []);

  // Persist playlist to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(PLAYLIST_KEY, JSON.stringify(playlist));
    } catch {
      // ignore
    }
  }, [playlist]);

  // ── Search ──────────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    setTab('results');

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Failed to fetch results.');
        setVideos([]);
        return;
      }

      if (!data.videos || data.videos.length === 0) {
        setError('No results found. Try a different search.');
        setVideos([]);
        return;
      }

      setVideos(data.videos as VideoItem[]);
    } catch {
      setError('Network error. Please check your connection.');
      setVideos([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ── Playback helpers ─────────────────────────────────────────────────────────
  const getCurrentQueue = useCallback((): VideoItem[] => {
    // If we're showing playlist tab or the current video is from the playlist,
    // use the playlist as queue; otherwise use search results.
    return tab === 'playlist' && playlist.length > 0 ? playlist : videos;
  }, [tab, playlist, videos]);

  const playNextVideo = useCallback(() => {
    const queue = getCurrentQueue();
    if (!currentVideo || queue.length === 0) return;

    if (loop) {
      const iframe = document.querySelector<HTMLIFrameElement>(
        "iframe[src*='youtube.com']",
      );
      if (iframe?.contentWindow) {
        iframe.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [0, true] }),
          'https://www.youtube.com',
        );
        iframe.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          'https://www.youtube.com',
        );
        setIsPlayerPlaying(true);
      }
      return;
    }

    const idx = queue.findIndex((v) => v.id === currentVideo.id);
    let next: VideoItem;

    if (shuffle && queue.length > 1) {
      const candidates = queue.filter((v) => v.id !== currentVideo.id);
      next = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      next = queue[idx + 1] ?? queue[0]; // wrap around
    }

    setCurrentVideo(next);
    setIsPlayerPlaying(true);
  }, [currentVideo, getCurrentQueue, loop, shuffle]);

  const playPreviousVideo = useCallback(() => {
    const queue = getCurrentQueue();
    if (!currentVideo || queue.length === 0) return;
    const idx = queue.findIndex((v) => v.id === currentVideo.id);

    if (shuffle && queue.length > 1) {
      const candidates = queue.filter((v) => v.id !== currentVideo.id);
      const previous =
        candidates[Math.floor(Math.random() * candidates.length)];
      setCurrentVideo(previous);
      setIsPlayerPlaying(true);
      return;
    }

    const previous = queue[idx - 1] ?? queue[queue.length - 1];
    setCurrentVideo(previous);
    setIsPlayerPlaying(true);
  }, [currentVideo, getCurrentQueue, shuffle]);

  const handleVideoSelect = (video: VideoItem) => {
    setCurrentVideo(video);
    setIsPlayerPlaying(true);
  };

  // ── Playlist helpers ─────────────────────────────────────────────────────────
  const addToPlaylist = useCallback((video: VideoItem) => {
    setPlaylist((prev) => {
      if (prev.some((v) => v.id === video.id)) return prev;
      return [...prev, video];
    });
  }, []);

  const removeFromPlaylist = useCallback((id: string) => {
    setPlaylist((prev) => prev.filter((v) => v.id !== id));
  }, []);

  const clearPlaylist = useCallback(() => {
    setPlaylist([]);
  }, []);

  // ── Keyboard shortcut: Space = toggle play/pause via postMessage ─────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Avoid interfering with text input
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      )
        return;

      if (e.code === 'Space') {
        e.preventDefault();
        // Toggle play/pause via YouTube iframe postMessage
        const iframe = document.querySelector<HTMLIFrameElement>(
          "iframe[src*='youtube.com']",
        );
        if (!iframe?.contentWindow) return;
        const command = isPlayerPlaying ? 'pauseVideo' : 'playVideo';
        iframe.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: command, args: [] }),
          'https://www.youtube.com',
        );
        setIsPlayerPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPlayerPlaying]);

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-gray-100">
      {/* ── Header ── */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            {/* Logo */}
            <div className="w-8 h-8 bg-red-600 rounded-md flex items-center justify-center shrink-0">
              <svg
                className="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z" />
              </svg>
            </div>
            <h1 className="text-lg font-bold tracking-tight">TrackConsole</h1>
          </div>

          {/* Search bar */}
          <SearchBar onSearch={handleSearch} isLoading={isLoading} />

          {/* Spacer for alignment */}
          <div className="w-8 hidden md:block" />
        </div>
      </header>

      {/* ── Main layout ── */}
      <main className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: search results / playlist */}
        <section className="lg:col-span-2 space-y-4">
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-gray-800 pb-1">
            <TabButton
              active={tab === 'results'}
              onClick={() => setTab('results')}
            >
              Results
              {videos.length > 0 && (
                <span className="ml-1 text-xs text-gray-500">
                  ({videos.length})
                </span>
              )}
            </TabButton>
            <TabButton
              active={tab === 'playlist'}
              onClick={() => setTab('playlist')}
            >
              Playlist
              {playlist.length > 0 && (
                <span className="ml-1 text-xs text-red-500">
                  ({playlist.length})
                </span>
              )}
            </TabButton>
          </div>

          {/* Error message */}
          {error && tab === 'results' && (
            <div className="flex items-center gap-2 bg-red-900/20 border border-red-700/30 text-red-400 text-sm px-4 py-3 rounded-lg">
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {error}
            </div>
          )}

          {/* Content */}
          {tab === 'results' ? (
            isLoading ? (
              <LoadingSkeletons />
            ) : (
              <VideoList
                videos={videos}
                currentId={currentVideo?.id ?? null}
                playlist={playlist}
                onSelect={handleVideoSelect}
                onAddToPlaylist={addToPlaylist}
                onRemoveFromPlaylist={removeFromPlaylist}
              />
            )
          ) : (
            <Playlist
              playlist={playlist}
              currentId={currentVideo?.id ?? null}
              onSelect={handleVideoSelect}
              onRemove={removeFromPlaylist}
              onClear={clearPlaylist}
            />
          )}
        </section>

        {/* Right: player */}
        <aside className="space-y-4">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
              Now Playing
            </h2>
            <Player
              video={currentVideo}
              onEnded={playNextVideo}
              onError={playNextVideo}
              onPlayStateChange={setIsPlayerPlaying}
              volume={volume}
            />
          </div>

          {currentVideo && (
            <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Controls
              </h3>

              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={playPreviousVideo}
                  className="px-3 py-1.5 text-xs rounded bg-gray-800 text-gray-300 hover:bg-gray-700"
                >
                  Prev
                </button>
                <button
                  onClick={playNextVideo}
                  className="px-3 py-1.5 text-xs rounded bg-gray-800 text-gray-300 hover:bg-gray-700"
                >
                  Next
                </button>
                <button
                  onClick={() => setShuffle((prev) => !prev)}
                  className={`px-3 py-1.5 text-xs rounded transition-colors ${
                    shuffle
                      ? 'bg-red-600/20 border border-red-500/40 text-red-300'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  Shuffle
                </button>
                <button
                  onClick={() => setLoop((prev) => !prev)}
                  className={`px-3 py-1.5 text-xs rounded transition-colors ${
                    loop
                      ? 'bg-red-600/20 border border-red-500/40 text-red-300'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  Loop
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Volume</span>
                  <span>{volume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full accent-red-500"
                  aria-label="Volume"
                />
              </div>
            </div>
          )}

          {/* Keyboard shortcut hint */}
          {currentVideo && (
            <p className="text-xs text-gray-700 text-center">
              Press{' '}
              <kbd className="bg-gray-800 px-1 py-0.5 rounded text-gray-400">
                Space
              </kbd>{' '}
              to pause · click ★ to save
            </p>
          )}
        </aside>
      </main>
    </div>
  );
}

// ── Helper sub-components ────────────────────────────────────────────────────

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 text-sm rounded-t transition-colors ${
        active
          ? 'text-gray-100 border-b-2 border-red-500'
          : 'text-gray-500 hover:text-gray-300'
      }`}
    >
      {children}
    </button>
  );
}

function LoadingSkeletons() {
  return (
    <ul className="space-y-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 p-2 rounded-lg">
          <div className="w-5 h-3 bg-gray-800 rounded animate-pulse" />
          <div className="w-14 h-10 bg-gray-800 rounded animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-gray-800 rounded animate-pulse w-3/4" />
            <div className="h-2 bg-gray-800 rounded animate-pulse w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}
