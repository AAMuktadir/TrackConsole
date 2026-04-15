# TrackConsole Requirements & Delivery Tracker

This document is the implementation source of truth for the app.

Legend:

- [x] implemented in code
- [ ] pending or needs verification

## Project Identity

- Product name: TrackConsole (YouTube Music Lite)
- Goal: Office-safe, lightweight web app for searching and playing music via official YouTube APIs only.
- Platform: Next.js App Router, deployable on Vercel.

## Non-Negotiable Constraints

- Must only use YouTube Data API v3 for discovery.
- Must only use YouTube iframe embed for playback.
- Must not download, restream, or scrape YouTube content.
- Must keep API key server-side only.
- Must handle blocked/non-embeddable videos gracefully.
- Must remain compliant with YouTube API Services terms.

## Tech Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- React hooks
- localStorage for persistence
- No database

## Environment Variables

- Required: `YT_API_KEY`

## Required App Structure

- `app/page.tsx`
- `app/api/search/route.ts`
- `components/SearchBar.tsx`
- `components/VideoList.tsx`
- `components/Player.tsx`
- `components/Playlist.tsx` (optional but included in this repo)
- `lib/youtube.ts`

## Feature Checklist

### Search

- [x] Search input in UI
- [x] Route call: `/api/search?q=QUERY`
- [x] YouTube search with parameters:
  - [x] `part=snippet`
  - [x] `type=video`
  - [x] `maxResults=10` (or controlled value)
  - [x] `q={query}`
  - [x] `key={YT_API_KEY}`

### Results List

- [x] Thumbnail displayed
- [x] Title displayed
- [x] Channel name displayed
- [x] Click result loads selected video in player

### Player

- [x] Uses iframe embed: `https://www.youtube.com/embed/{videoId}`
- [x] Autoplay on selection
- [x] Handles embed error and skips to next video

### Music Optimization

- [x] Query enhanced with `official audio` or `topic`
- [x] Filters out non-music content (live/interview/podcast)

### Autoplay Next

- [x] Advance to next item when current video ends

### Playlist (Local)

- [x] Add/remove videos
- [x] Persist playlist in localStorage
- [x] Restore playlist on reload

### Recent Searches

- [x] Save last 5 searches in localStorage

### UI/UX

- [x] Dark mode
- [x] Minimal and clean layout
- [x] Responsive desktop/mobile behavior
- [x] Fast perceived loading states
- [x] Feels like a dashboard/tool

### Error Handling

- [x] API/network failure messages
- [x] No results state
- [x] Quota limit handling
- [x] Blocked embed handling

### Performance

- [x] Debounced search
- [x] Avoid unnecessary rerenders
- [x] Optional in-memory caching

### Security

- [x] API key never exposed in frontend bundle
- [x] Browser calls internal route only
- [x] Basic server-side request rate limiting

### Deployment

- [ ] Works on Vercel (needs deployment verification)
- [x] Serverless API route compatible

## Optional Advanced Features

- [x] Space shortcut for play/pause
- [x] Volume control
- [x] Shuffle mode
- [x] Loop mode
- [ ] Smart recommendations from current context

## Delivery Plan (Execution Order)

1. Setup and docs hardening (Yarn-first, env, Vercel notes).
2. API route correctness, validation, and quota-aware behavior.
3. Search UX and request-control tuning.
4. Player stability and next-track reliability.
5. Persistence polish for playlist and recent searches.
6. UI state polish and responsive QA.
7. Security and deployment verification.
8. Optional advanced controls.

## Change Log

- 2026-04-15: Created initial tracker from the provided project brief.
- 2026-04-15: Added progress tracking and implementation status.
- 2026-04-15: Implemented advanced playback controls (volume, shuffle, loop, prev/next).
- 2026-04-15: Added server-side API rate limiting for quota protection.
