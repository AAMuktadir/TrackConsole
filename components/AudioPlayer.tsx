'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useCallback } from 'react';
import type { MusicTrack } from '@/lib/providers/types';
import { SOURCE_LABELS } from '@/lib/providers/labels';

interface AudioPlayerProps {
  track: MusicTrack | null;
  onEnded: () => void;
  onError: () => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  volume?: number;
}

/** Format seconds → m:ss */
function fmtTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function AudioPlayer({
  track,
  onEnded,
  onError,
  onPlayStateChange,
  volume = 60,
}: AudioPlayerProps) {
  // ── YouTube iframe state ──────────────────────────────────────────────────
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [embedError, setEmbedError] = useState(false);

  // ── HTML5 audio state ─────────────────────────────────────────────────────
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);

  // Reset on track change
  useEffect(() => {
    setEmbedError(false);
    setAudioError(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(Boolean(track));
    onPlayStateChange?.(Boolean(track));
  }, [track, onPlayStateChange]);

  // ── YouTube postMessage: volume ───────────────────────────────────────────
  useEffect(() => {
    if (!track || track.source !== 'youtube') return;
    const fw = iframeRef.current?.contentWindow;
    if (!fw) return;
    fw.postMessage(
      JSON.stringify({ event: 'command', func: 'setVolume', args: [volume] }),
      'https://www.youtube.com',
    );
    fw.postMessage(
      JSON.stringify({
        event: 'command',
        func: volume === 0 ? 'mute' : 'unMute',
        args: [],
      }),
      'https://www.youtube.com',
    );
  }, [volume, track]);

  // ── YouTube postMessage: state events ────────────────────────────────────
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const allowed = ['https://www.youtube.com', 'https://youtube.com'];
      if (!allowed.includes(event.origin)) return;
      try {
        const data =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.event === 'onStateChange') {
          if (data.info === 0) { onPlayStateChange?.(false); onEnded(); }
          if (data.info === 1) onPlayStateChange?.(true);
          if (data.info === 2) onPlayStateChange?.(false);
        }
        if (data?.event === 'onError') {
          console.warn('YouTube player error:', data.info);
          setEmbedError(true);
          if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
          skipTimerRef.current = setTimeout(onError, 1500);
        }
      } catch { /* ignore non-JSON */ }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onEnded, onError, onPlayStateChange]);

  // ── HTML5 audio: volume sync ──────────────────────────────────────────────
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // ── HTML5 audio: play/pause when track changes ───────────────────────────
  useEffect(() => {
    if (!track || track.source === 'youtube') return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume / 100;
    audio.play().catch(() => setAudioError(true));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  // Cleanup timers
  useEffect(() => () => {
    if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
  }, []);

  // ── HTML5 audio helpers ───────────────────────────────────────────────────
  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().catch(() => setAudioError(true));
    } else {
      audio.pause();
    }
  }, []);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Number(e.target.value);
    setCurrentTime(Number(e.target.value));
  }, []);

  // ── Empty state ───────────────────────────────────────────────────────────
  if (!track) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-600 gap-3">
        <svg className="w-12 h-12 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
        </svg>
        <p className="text-sm">Select a track to start listening</p>
      </div>
    );
  }

  // ── Track info header (shared) ────────────────────────────────────────────
  const trackInfo = (
    <div className="flex items-start gap-3 px-1">
      <div className="relative w-12 h-12 rounded overflow-hidden shrink-0 bg-gray-800">
        <Image
          src={track.thumbnail}
          alt={track.title}
          fill
          sizes="48px"
          className="object-cover"
          unoptimized
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-100 truncate">{track.title}</p>
        <p className="text-xs text-gray-500 truncate">{track.artist}</p>
        <SourceBadge source={track.source} />
      </div>
    </div>
  );

  // ── YouTube player ────────────────────────────────────────────────────────
  if (track.source === 'youtube') {
    const embedUrl = `https://www.youtube.com/embed/${track.id}?autoplay=1&enablejsapi=1&origin=${
      typeof window !== 'undefined' ? window.location.origin : ''
    }&rel=0&modestbranding=1`;

    return (
      <div className="space-y-3">
        {trackInfo}

        {embedError ? (
          <EmbedErrorCard />
        ) : (
          /* YouTube requires a visible player – we keep it compact */
          <div className="relative w-full rounded-lg overflow-hidden bg-black" style={{ aspectRatio: '16/9', maxHeight: '120px' }}>
            <iframe
              ref={iframeRef}
              key={track.id}
              src={embedUrl}
              title={track.title}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0"
              onLoad={() => {
                const fw = iframeRef.current?.contentWindow;
                if (!fw) return;
                fw.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), 'https://www.youtube.com');
                fw.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }), 'https://www.youtube.com');
                fw.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [volume] }), 'https://www.youtube.com');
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

  // ── HTML5 audio player (Deezer / Jamendo) ────────────────────────────────
  const isDeezer = track.source === 'deezer';

  return (
    <div className="space-y-3">
      {trackInfo}

      {/* Hidden HTML5 audio element */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        key={track.id}
        src={track.audioUrl}
        preload="metadata"
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onDurationChange={() => setDuration(audioRef.current?.duration ?? 0)}
        onPlay={() => { setIsPlaying(true); onPlayStateChange?.(true); }}
        onPause={() => { setIsPlaying(false); onPlayStateChange?.(false); }}
        onEnded={() => { setIsPlaying(false); onPlayStateChange?.(false); onEnded(); }}
        onError={() => { setAudioError(true); skipTimerRef.current = setTimeout(onError, 1500); }}
      />

      {audioError ? (
        <EmbedErrorCard message="Audio unavailable." />
      ) : (
        <div className="bg-gray-900 rounded-lg px-4 py-3 space-y-3">
          {/* Progress bar */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="w-full accent-red-500 h-1 cursor-pointer"
              aria-label="Seek"
            />
            <div className="flex justify-between text-xs text-gray-600">
              <span>{fmtTime(currentTime)}</span>
              <span>
                {isDeezer && !duration
                  ? '0:30 preview'
                  : fmtTime(duration)}
              </span>
            </div>
          </div>

          {/* Play / Pause button */}
          <div className="flex justify-center">
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center transition-colors"
            >
              {isPlaying ? (
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7L8 5z" />
                </svg>
              )}
            </button>
          </div>

          {isDeezer && (
            <p className="text-xs text-gray-600 text-center">
              30-second preview via Deezer
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Small helper components ──────────────────────────────────────────────────

const SOURCE_COLORS: Record<string, string> = {
  youtube: 'bg-red-900/40 text-red-400 border-red-700/40',
  deezer: 'bg-purple-900/40 text-purple-400 border-purple-700/40',
  jamendo: 'bg-green-900/40 text-green-400 border-green-700/40',
};

function SourceBadge({ source }: { source: string }) {
  const label = SOURCE_LABELS[source] ?? source;
  const color = SOURCE_COLORS[source] ?? 'bg-gray-800 text-gray-400';
  return (
    <span className={`inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded border ${color}`}>
      {label}
    </span>
  );
}

function EmbedErrorCard({ message = 'This track cannot be played.' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-24 bg-gray-900 rounded-lg text-gray-500 gap-2 text-sm">
      <svg className="w-6 h-6 text-red-500/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>{message}</span>
      <span className="text-xs text-gray-600">Skipping to next…</span>
    </div>
  );
}
