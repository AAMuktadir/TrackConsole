# TrackConsole

A lightweight music search and playback application built with Next.js and TypeScript using the official YouTube Data API.

TrackConsole provides a clean, dashboard-style interface for searching music, playing videos through YouTube's embedded player, managing playlists, and keeping track of recent searches.

🌐 **Live Demo:** https://track-console.vercel.app/  
💻 **GitHub:** https://github.com/AAMuktadir/TrackConsole

---

## Overview

TrackConsole is a personal project focused on API integration, media search, frontend state management, and persistent browser-side user preferences.

The application communicates with the YouTube Data API through server-side Next.js routes, allowing users to search for tracks while keeping the API key outside the client bundle.

Playback uses YouTube's official embedded player rather than downloading or directly serving media content.

---

## Features

### Music Search

Search for music and videos using the YouTube Data API.

The application retrieves relevant search results and displays them through a focused listening interface.

### YouTube Playback

Selected results can be played directly through YouTube's official iframe player.

This keeps playback integrated into the application while relying on YouTube's supported playback mechanism.

### Playlist Management

Users can create and maintain a lightweight local playlist experience.

Playlist data is stored in the browser so it can remain available between sessions.

### Recent Searches

TrackConsole keeps a history of recent searches for easier navigation back to previously searched music.

Recent search information is persisted locally in the browser.

### Persistent Local State

Browser `localStorage` is used for data such as:

- Playlists
- Recent search history
- User-specific client-side state

This allows useful application state to remain available after page refreshes.

### Responsive Interface

The interface is designed to work across desktop and smaller screen sizes while maintaining a compact dashboard-style layout.

---

## Tech Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS

### API

- YouTube Data API v3

### Browser APIs

- localStorage

### Deployment

- Vercel

---

## Application Flow

A simplified search and playback flow:

```text
User Search
    ↓
TrackConsole UI
    ↓
Next.js Server Route
    ↓
YouTube Data API v3
    ↓
Search Results
    ↓
User Selects Track
    ↓
YouTube iframe Player
```

This approach keeps API communication separate from the main client interface.

---

## API Integration

TrackConsole uses the official **YouTube Data API v3** for search functionality.

Instead of exposing the YouTube API key directly in client-side code, requests are handled through server-side Next.js functionality.

Simplified flow:

```text
Browser
   ↓
Next.js Server Route
   ↓
YouTube Data API
   ↓
Normalized Response
   ↓
Browser UI
```

This keeps sensitive API configuration away from the client bundle.

---

## Playback

Playback uses YouTube's official embedded player.

```text
Search Result
    ↓
YouTube Video ID
    ↓
Embedded YouTube Player
```

TrackConsole does not download or independently host YouTube audio or video content.

---

## Local Persistence

The application uses browser storage to preserve useful client-side data.

Examples include:

```text
Playlist
Recent Searches
```

Using `localStorage` keeps the application lightweight without requiring a separate database for personal listening state.

---

## Interesting Technical Implementation

### Server-Side API Key Handling

YouTube API requests are routed through the application server rather than exposing credentials directly in frontend code.

This provides a cleaner separation between:

- Client interface
- API configuration
- External service communication

### Search-to-Playback Workflow

The interface connects API search results directly to the embedded player.

The basic interaction is:

```text
Search
→ Select Result
→ Load Video
→ Play
```

### Persistent Playlists

Playlist information is stored locally so users can maintain a simple collection without requiring an account or remote database.

### Recent Search History

Recent searches are stored locally and can be reused across sessions.

This provides lightweight persistence without introducing unnecessary backend complexity.

---

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/AAMuktadir/TrackConsole.git
cd TrackConsole
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

The application requires access to the YouTube Data API.

Create the appropriate local environment file and provide your YouTube API key using the environment variable expected by the current application code.

Do not commit API credentials to the repository.

### Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## Build

```bash
npm run build
npm start
```

---

## YouTube API Setup

To run the project locally, you will need access to the **YouTube Data API v3**.

Typical setup involves:

1. Creating or selecting a Google Cloud project
2. Enabling the YouTube Data API v3
3. Creating API credentials
4. Adding the API key to the application's local environment configuration

The API key should remain server-side and should not be committed to Git.

---

## Deployment

TrackConsole is deployed on Vercel.

🌐 https://track-console.vercel.app/

Environment variables required by the YouTube API integration should be configured through the deployment environment rather than stored in source control.

---

## Project Status

**Active / Personal Project**

TrackConsole demonstrates practical integration with an external media API while keeping the application intentionally lightweight.

---

## Future Improvements

Potential improvements include:

- Expand playlist management
- Add additional playback controls
- Improve search filtering
- Improve mobile listening experience
- Add stronger error handling for API failures
- Improve loading and empty states
- Add automated testing
- Add additional user preferences
- Improve accessibility and keyboard navigation

---

## What I Learned

This project provided practical experience with:

- External REST API integration
- YouTube Data API v3
- Next.js server-side API handling
- TypeScript
- Media search workflows
- Embedded media playback
- Browser persistence with localStorage
- Frontend state management
- Vercel deployment

---

## About Me

I'm **Abdullah Al Muktadir**, a Full Stack Developer with 4+ years of experience building enterprise applications, internal business systems, e-commerce platforms, and modern web applications.

My primary areas of work include:

- Next.js
- React
- TypeScript
- Node.js
- REST APIs
- PostgreSQL
- AWS
- Docker
- Linux
- CI/CD

---

## Connect

- **Portfolio:** https://muktadir.netlify.app
- **LinkedIn:** https://linkedin.com/in/aa-muktadir
- **GitHub:** https://github.com/AAMuktadir
- **Email:** muktadir.96@gmail.com

---

## Usage

This project is intended for personal development, learning, and demonstration purposes.

YouTube search and playback functionality relies on Google's YouTube services and should be used in accordance with the applicable YouTube and Google API terms.
