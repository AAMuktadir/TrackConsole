'use client';

import { useEffect, useRef, useState } from 'react';
import type { VideoItem } from '@/lib/youtube';

interface PlayerProps {
  video: VideoItem | null;
  onEnded: () => void;
  onError: () => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  volume?: number;
}

export default function Player({
  video,
  onEnded,
  onError,
  onPlayStateChange,
  volume = 60,
}: PlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [embedError, setEmbedError] = useState(false);

  // Reset error state whenever the video changes
  useEffect(() => {
    setEmbedError(false);
    onPlayStateChange?.(Boolean(video));
  }, [video, onPlayStateChange]);

  useEffect(() => {
    if (!video) return;
    const frameWindow = iframeRef.current?.contentWindow;
    if (!frameWindow) return;

    frameWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'setVolume', args: [volume] }),
      'https://www.youtube.com',
    );

    frameWindow.postMessage(
      JSON.stringify({
        event: 'command',
        func: volume === 0 ? 'mute' : 'unMute',
        args: [],
      }),
      'https://www.youtube.com',
    );
  }, [volume, video]);

  useEffect(() => {
    return () => {
      if (skipTimerRef.current) {
        clearTimeout(skipTimerRef.current);
      }
    };
  }, []);

  // Listen for YouTube iframe API messages (video ended, errors, etc.)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only handle messages from YouTube's exact origins
      const allowedOrigins = ['https://www.youtube.com', 'https://youtube.com'];
      if (!allowedOrigins.includes(event.origin)) return;

      try {
        const data =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;

        if (data?.event === 'onStateChange') {
          // YT.PlayerState.ENDED = 0
          if (data.info === 0) {
            onPlayStateChange?.(false);
            onEnded();
          }
          // YT.PlayerState.PLAYING = 1
          if (data.info === 1) {
            onPlayStateChange?.(true);
          }
          // YT.PlayerState.PAUSED = 2
          if (data.info === 2) {
            onPlayStateChange?.(false);
          }
        }

        if (data?.event === 'onError') {
          console.warn('YouTube player error:', data.info);
          setEmbedError(true);
          // Skip after a short delay to allow UI to show the error briefly
          if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
          skipTimerRef.current = setTimeout(onError, 1500);
        }
      } catch {
        // ignore non-JSON messages
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onEnded, onError, onPlayStateChange]);

  if (!video) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-600 gap-3">
        <svg
          className="w-12 h-12 opacity-30"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
          />
        </svg>
        <p className="text-sm">Select a track to start listening</p>
      </div>
    );
  }

  // Build embed URL with autoplay + enablejsapi so we get postMessage events
  const embedUrl = `https://www.youtube.com/embed/${video.id}?autoplay=1&enablejsapi=1&origin=${
    typeof window !== 'undefined' ? window.location.origin : ''
  }&rel=0&modestbranding=1`;

  return (
    <div className="space-y-3">
      {/* Video info */}
      <div className="px-1">
        <p className="text-sm font-semibold text-gray-100 truncate">
          {video.title}
        </p>
        <p className="text-xs text-gray-500">{video.channelTitle}</p>
      </div>

      {/* Player */}
      {embedError ? (
        <div className="flex flex-col items-center justify-center h-36 bg-gray-900 rounded-lg text-gray-500 gap-2 text-sm">
          <svg
            className="w-8 h-8 text-red-500/50"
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
          <span>This video cannot be embedded.</span>
          <span className="text-xs text-gray-600">Skipping to next…</span>
        </div>
      ) : (
        <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black">
          <iframe
            ref={iframeRef}
            key={video.id} // remount on video change to reset player
            src={embedUrl}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
            onLoad={() => {
              const frameWindow = iframeRef.current?.contentWindow;
              if (!frameWindow) return;

              frameWindow.postMessage(
                JSON.stringify({
                  event: 'command',
                  func: 'addEventListener',
                  args: ['onStateChange'],
                }),
                'https://www.youtube.com',
              );

              frameWindow.postMessage(
                JSON.stringify({
                  event: 'command',
                  func: 'addEventListener',
                  args: ['onError'],
                }),
                'https://www.youtube.com',
              );

              frameWindow.postMessage(
                JSON.stringify({
                  event: 'command',
                  func: 'setVolume',
                  args: [volume],
                }),
                'https://www.youtube.com',
              );
            }}
            onError={() => {
              setEmbedError(true);
              if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
              skipTimerRef.current = setTimeout(onError, 1500);
            }}
          />
        </div>
      )}
    </div>
  );
}
