import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: "Ayumu Test",
  description:
    "The chimpanzee working-memory test from the Cognitive Tradeoff Hypothesis. Numbers flash, then hide — tap them in order before your brain lets go. After every board, a simulated Ayumu runs the same one.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={plex.variable}>
      <body className="bg-lab-bg text-lab-fg font-lab antialiased">
        {children}
      </body>
    </html>
  );
}
