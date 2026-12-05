"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Map as MapIcon, Sprout } from "lucide-react";
import { BangladeshMap } from "@/components/game/BangladeshMap";
import type { Region } from "@/components/game/types";
import { apiGet } from "@/components/game/types";

export default function MapPage() {
  const [regions, setRegions] = useState<Region[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiGet<Region[]>("/api/regions");
        setRegions(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load regions.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main className="min-h-screen bg-cream text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-cream">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold text-forest">Green City</span>
          <span className="text-sm text-muted">আমি গাছ</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/game" className="rounded-full bg-forest px-4 py-2 text-cream hover:bg-forest-deep">
            Play
          </Link>
          <Link href="/families" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">
            Families
          </Link>
          <Link href="/leaderboard" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">
            Ranks
          </Link>
          <Link href="/profile" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">
            Profile
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <Link href="/game" className="inline-flex items-center gap-1 text-sm font-semibold text-forest">
          <ArrowLeft className="h-4 w-4" /> Back to your land
        </Link>
        <h1 className="mt-3 flex items-center gap-2 text-3xl font-bold text-forest-deep">
          <MapIcon className="h-7 w-7 text-forest-fresh" /> Bangladesh World Map
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Tap a division to see its live progress. Green coverage counts healthy, living trees
          only — a tree that dies stops contributing. As players plant and care for trees, each
          region moves from dry and barren towards a fully green Bangladesh.
        </p>

        {loading && <p className="mt-8 font-semibold">Loading the map…</p>}
        {error && <p className="mt-8 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-800">{error}</p>}
        {!loading && !error && regions.length === 0 && (
          <p className="mt-8 text-muted">No regions yet.</p>
        )}
        {!loading && !error && regions.length > 0 && (
          <div className="mt-8">
            <BangladeshMap regions={regions} />
          </div>
        )}
      </section>
    </main>
  );
}
