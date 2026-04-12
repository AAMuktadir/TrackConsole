import { NextRequest, NextResponse } from "next/server";
import {
  buildMusicQuery,
  parseSearchResults,
  type VideoItem,
} from "@/lib/youtube";

const YT_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

/**
 * GET /api/search?q=QUERY
 *
 * Proxies requests to the YouTube Data API v3 search endpoint.
 * The API key is stored in the YT_API_KEY environment variable and is
 * never exposed to the browser.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json(
      { error: "Query parameter 'q' is required." },
      { status: 400 }
    );
  }

  const apiKey = process.env.YT_API_KEY;
  if (!apiKey) {
    console.error("YT_API_KEY environment variable is not set.");
    return NextResponse.json(
      { error: "Server configuration error." },
      { status: 500 }
    );
  }

  const optimisedQuery = buildMusicQuery(query);

  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "15", // fetch a few extra so filtering still leaves ~10
    q: optimisedQuery,
    key: apiKey,
    videoCategoryId: "10", // Music category
    videoEmbeddable: "true", // Only return embeddable videos
  });

  try {
    const response = await fetch(`${YT_SEARCH_URL}?${params.toString()}`, {
      // Cache for 60 seconds – avoids hammering the API on repeated queries
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("YouTube API error:", response.status, errorBody);

      if (response.status === 403) {
        return NextResponse.json(
          { error: "YouTube API quota exceeded. Please try again later." },
          { status: 429 }
        );
      }

      return NextResponse.json(
        { error: "Failed to fetch results from YouTube." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const videos: VideoItem[] = parseSearchResults(data);

    return NextResponse.json({ videos });
  } catch (err) {
    console.error("Unexpected error in /api/search:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
