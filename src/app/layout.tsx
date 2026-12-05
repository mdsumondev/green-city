import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Green City — আমি গাছ | One Seed. One Tree. One Greener Bangladesh.",
  description:
    "A 3D multiplayer tree-growing simulation game. Plant one seed, keep it alive, and transform Bangladesh into a greener world.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-cream text-ink antialiased">{children}</body>
    </html>
  );
}
