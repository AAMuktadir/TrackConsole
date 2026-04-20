import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrackConsole – Multi-Source Music Player",
  description:
    "Audio-first music search and player powered by YouTube, Deezer, and Jamendo.",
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
