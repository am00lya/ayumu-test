import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { description, title } from "@/content/words";
import "./globals.css";

// The same pair as amulya's own site: Bricolage for the title and headings,
// Figtree for everything else, the numbers on the screen included.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--f-bricolage",
});
const figtree = Figtree({
  subsets: ["latin"],
  variable: "--f-figtree",
});

export const metadata: Metadata = { title, description };

export const viewport: Viewport = {
  themeColor: "#fdfcf9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable}`}>
      <body>{children}</body>
    </html>
  );
}
