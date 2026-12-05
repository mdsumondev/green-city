"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Leaf, Sprout, Trophy, Users } from "lucide-react";
import type { Family, LeaderboardEntry, Region } from "@/components/game/types";
import { apiGet } from "@/components/game/types";

type Tab = "players" | "families" | "regions";

export default function LeaderboardPage() {
  const [tab, setTab] = useState<Tab>("players");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [board, fams, regs] = await Promise.all([
          apiGet<LeaderboardEntry[]>("/api/leaderboard?limit=50"),
          apiGet<Family[]>("/api/families"),
          apiGet<Region[]>("/api/regions"),
        ]);
        setEntries(board);
        setFamilies(fams);
        setRegions(regs);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load rankings.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const sortedRegions = [...regions].sort(
    (a, b) => b.healthyTrees - a.healthyTrees || b.greenScore - a.greenScore,
  );
  const sortedFamilies = [...families].sort((a, b) => b.memberCount - a.memberCount);

  return (
    <main className="min-h-screen bg-cream text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-cream">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold text-forest">Green City</span>
          <span className="text-sm text-muted">আমি গাছ</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/game" className="rounded-full bg-forest px-4 py-2 text-cream hover:bg-forest-deep">Play</Link>
          <Link href="/map" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">Map</Link>
          <Link href="/families" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">Families</Link>
          <Link href="/profile" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">Profile</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-forest-deep">
          <Trophy className="h-7 w-7 text-forest-fresh" /> Leaderboard
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Rankings reward healthy, living trees — not just seeds planted. A player&apos;s score is
          living healthy trees × 100 plus XP, calculated on the server from real game data.
        </p>

        <div className="mt-6 flex gap-2">
          {(
            [
              ["players", "Players"],
              ["families", "Tree Families"],
              ["regions", "Divisions"],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                tab === key ? "bg-forest text-cream" : "border border-forest/20 bg-white text-forest-deep"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && <p className="mt-8 font-semibold">Loading rankings…</p>}
        {error && <p className="mt-8 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-800">{error}</p>}

        {!loading && !error && tab === "players" && (
          <div className="mt-6 space-y-2">
            {entries.length === 0 && <p className="text-muted">No rankings yet — plant your first tree!</p>}
            {entries.map((e, i) => (
              <div key={e.userId} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
                <span className="font-semibold text-forest-deep">
                  #{i + 1} {e.name}
                </span>
                <span className="text-sm text-muted">
                  {e.livingTrees} living trees · {e.xp} XP · score {e.score}
                </span>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && tab === "families" && (
          <div className="mt-6 space-y-2">
            <p className="text-sm text-muted">
              Family ranking is by member count for now — family scoring from healthy trees is
              not yet tracked by the server API.
            </p>
            {sortedFamilies.length === 0 && <p className="text-muted">No families yet.</p>}
            {sortedFamilies.map((f, i) => (
              <div key={f.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
                <span className="flex items-center gap-2 font-semibold text-forest-deep">
                  <Users className="h-4 w-4 text-forest-fresh" /> #{i + 1} {f.name}
                </span>
                <span className="text-sm text-muted">{f.memberCount} members</span>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && tab === "regions" && (
          <div className="mt-6 space-y-2">
            <p className="text-sm text-muted">
              Divisions ranked by healthy, living trees — the same measure that drives the
              Bangladesh map&apos;s green coverage.
            </p>
            {sortedRegions.length === 0 && <p className="text-muted">No regions yet.</p>}
            {sortedRegions.map((r, i) => (
              <div key={r.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
                <span className="flex items-center gap-2 font-semibold text-forest-deep">
                  <Leaf className="h-4 w-4 text-forest-fresh" /> #{i + 1} {r.division}
                </span>
                <span className="text-sm text-muted">
                  {r.healthyTrees}/{r.totalTrees} healthy · green score {r.greenScore}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
