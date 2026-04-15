'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
}

const MAX_RECENT = 5;
const STORAGE_KEY = 'trackconsole_recent_searches';
const DEBOUNCE_MS = 400;

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [value, setValue] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showRecent, setShowRecent] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmittedRef = useRef('');

  // Load recent searches from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setRecentSearches(JSON.parse(stored) as string[]);
    } catch {
      // ignore parse errors
    }
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  const saveSearch = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      const updated = [
        trimmed,
        ...recentSearches.filter((s) => s !== trimmed),
      ].slice(0, MAX_RECENT);
      setRecentSearches(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
    },
    [recentSearches],
  );

  const handleSubmit = useCallback(
    (query: string) => {
      const trimmed = query.trim().replace(/\s+/g, ' ');
      if (trimmed.length < 2) return;
      if (trimmed === lastSubmittedRef.current) return;
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      lastSubmittedRef.current = trimmed;
      saveSearch(trimmed);
      onSearch(trimmed);
      setShowRecent(false);
    },
    [onSearch, saveSearch],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setValue(v);
    // Debounced live search
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (v.trim().length >= 2) {
      debounceTimer.current = setTimeout(() => {
        handleSubmit(v);
      }, DEBOUNCE_MS);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit(value);
    } else if (e.key === 'Escape') {
      setShowRecent(false);
    }
  };

  const handleRecentClick = (query: string) => {
    setValue(query);
    lastSubmittedRef.current = '';
    handleSubmit(query);
  };

  const clearRecent = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setShowRecent(false);
  };

  return (
    <div className="relative w-full max-w-2xl">
      <div className="flex items-center gap-2 bg-[#1a1a1a] border border-gray-700 rounded-lg px-4 py-2 focus-within:border-red-500 transition-colors">
        {/* Search icon */}
        <svg
          className="w-5 h-5 text-gray-400 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowRecent(true)}
          onBlur={() => setTimeout(() => setShowRecent(false), 150)}
          placeholder="Search for music…"
          className="flex-1 bg-transparent outline-none text-gray-100 placeholder-gray-500 text-sm"
          aria-label="Search music"
        />

        {/* Loading spinner */}
        {isLoading && (
          <svg
            className="w-4 h-4 text-red-500 animate-spin shrink-0"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
        )}

        {/* Clear button */}
        {value && !isLoading && (
          <button
            onClick={() => {
              setValue('');
              lastSubmittedRef.current = '';
            }}
            className="text-gray-500 hover:text-gray-300"
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* Recent searches dropdown */}
      {showRecent && recentSearches.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a1a] border border-gray-700 rounded-lg shadow-xl z-10 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-700">
            <span className="text-xs text-gray-500 uppercase tracking-wider">
              Recent
            </span>
            <button
              onClick={clearRecent}
              className="text-xs text-gray-500 hover:text-gray-300"
            >
              Clear
            </button>
          </div>
          {recentSearches.map((s) => (
            <button
              key={s}
              onMouseDown={() => handleRecentClick(s)}
              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 flex items-center gap-2"
            >
              <svg
                className="w-3 h-3 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
