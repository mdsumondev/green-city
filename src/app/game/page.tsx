"use client";

import dynamic from "next/dynamic";

const GameClient = dynamic(() => import("@/components/game/GameClient").then((m) => ({ default: m.GameClient })), {
  ssr: false,
  loading: () => (
    <main className="flex min-h-screen flex-col items-center justify-center bg-forest-deep text-cream">
      <p className="font-semibold">Growing your world…</p>
      <p className="mt-1 text-sm text-cream/70">Loading the 3D game.</p>
    </main>
  ),
});

export default function GamePage() {
  return <GameClient />;
}
