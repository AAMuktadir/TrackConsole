import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrackConsole – YouTube Music Lite",
  description:
    "A minimal, office-safe music player powered by YouTube Data API.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0f0f0f] text-gray-100 antialiased">
        {children}
      </body>
    </html>
  );
}
