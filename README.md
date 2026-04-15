# TrackConsole

TrackConsole is a lightweight, office-safe music search and playback app built with Next.js App Router. It uses YouTube Data API v3 for discovery and YouTube iframe embeds for playback.

## Why This Exists

TrackConsole provides a minimal listening experience (Spotify-like flow) while staying compliant with YouTube platform rules:

- Search through official YouTube Data API v3
- Play using official iframe embeds only
- No scraping, no download, no restreaming

## Tech Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- React hooks
- localStorage (no database)

## Requirements Tracker

Full requirements, features, and implementation checklist are tracked in:

- `docs/PROJECT_REQUIREMENTS.md`

Use that file as the source of truth while building.

## Current App Flow

1. User types a query in `SearchBar`.
2. Client requests `/api/search?q=...`.
3. Server route uses `YT_API_KEY` to call YouTube Data API v3.
4. Response is normalized in `lib/youtube.ts`.
5. UI renders results in `VideoList`.
6. Selected video plays in `Player` via iframe.
7. Playlist and recent searches persist in localStorage.

## Project Structure

```text
app/
	page.tsx
	api/search/route.ts
components/
	SearchBar.tsx
	VideoList.tsx
	Player.tsx
	Playlist.tsx
lib/
	youtube.ts
docs/
	PROJECT_REQUIREMENTS.md
```

## Prerequisites

- Node.js 20+
- Yarn 1.x or Yarn Berry
- A Google Cloud project with YouTube Data API v3 enabled

## Environment Variables

This app requires one server-side key:

```env
YT_API_KEY=your_youtube_api_key_here
```

Never expose this key in client-side variables.

## How To Get `YT_API_KEY`

1. Open Google Cloud Console.
2. Create/select a project.
3. Enable **YouTube Data API v3** for the project.
4. Go to **APIs & Services -> Credentials**.
5. Create **API key**.
6. Restrict the key:
   - API restriction: YouTube Data API v3
   - Application restriction: server IP (prod) or temporary unrestricted/local policy during development
7. Copy key into `.env.local`:

```env
YT_API_KEY=AIza...
```

8. Restart dev server after env changes.

## Local Setup (Yarn)

1. Install dependencies:

```bash
yarn install
```

2. Create env file:

```bash
# PowerShell (Windows)
Copy-Item .env.example .env.local

# Bash
cp .env.example .env.local
```

3. Add your real key to `.env.local`.

4. Run dev server:

```bash
yarn dev
```

5. Open:

```text
http://localhost:3000
```

## Scripts

```bash
yarn dev
yarn build
yarn start
yarn lint
```

## API Behavior

Endpoint:

- `GET /api/search?q=QUERY`

Server route behavior:

- Reads `YT_API_KEY` on server only
- Calls `https://www.googleapis.com/youtube/v3/search`
- Normalizes result items for UI consumption
- Returns friendly error messages for:
  - Missing query
  - Missing API key
  - Upstream API failure
  - Quota exhaustion (403 from YouTube)

## Product Features (Target)

- Search music videos
- Music-optimized query enhancement
- Filter obvious non-music results
- Play selected result in iframe
- Skip blocked/non-embeddable videos
- Autoplay next track when current ends
- Local playlist add/remove/persist
- Recent search history (last 5)
- Dark responsive dashboard-like UI

## Deployment (Vercel)

1. Import repository into Vercel.
2. Add env variable in Vercel project settings:
   - `YT_API_KEY`
3. Deploy.

Notes:

- App Router API route is serverless compatible.
- Keep key restricted and rotate if leaked.

## Troubleshooting

### "Server configuration error"

`YT_API_KEY` is missing or not loaded. Confirm `.env.local` and restart dev server.

### Quota exceeded errors

YouTube Data API uses quota units (search requests are expensive). Reduce request frequency and check quota in Google Cloud Console.

### No results found

Try broader terms, remove extra words, or search for artist + track name.

### Video does not play

Some videos cannot be embedded by owner policy; app should skip to next available item.

## Compliance Notes

TrackConsole is designed to remain within YouTube API terms by:

- Using Data API v3 for discovery
- Using iframe embeds for playback
- Avoiding media extraction, storage, or restreaming

## Status

Initial project scaffold is in place. See `docs/PROJECT_REQUIREMENTS.md` for the implementation checklist and delivery phases.
