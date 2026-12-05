"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Sprout, User as UserIcon, Volume2, VolumeX } from "lucide-react";
import type { GameTree, GameUser, LeaderboardEntry } from "@/components/game/types";
import { apiGet, levelForXp, xpIntoLevel } from "@/components/game/types";
import { isMuted, setMuted } from "@/components/game/sound";

interface PlayerMission {
  id: string;
  userId: string;
  missionId: string;
  progress: number;
  completed: boolean;
  joinedAt: string;
  mission: { id: string; title: string; description: string; type: string; target: number; rewardXp: number; rewardPoints: number } | null;
}

const OUTFIT_COLORS = ["#2e7d4f", "#3a7bd5", "#b5542e", "#7a4a8a", "#c9a227", "#d94f70"];

export default function ProfilePage() {
  const [user, setUser] = useState<GameUser | null>(null);
  const [trees, setTrees] = useState<GameTree[]>([]);
  const [missions, setMissions] = useState<PlayerMission[]>([]);
  const [rank, setRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [muted, setMutedState] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [characterName, setCharacterName] = useState("");
  const [outfitColor, setOutfitColor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMutedState(isMuted());
    (async () => {
      try {
        const [me, myTrees, myMissions, board] = await Promise.all([
          apiGet<GameUser>("/api/profile"),
          apiGet<GameTree[]>("/api/trees?limit=100"),
          apiGet<PlayerMission[]>("/api/missions/mine"),
          apiGet<LeaderboardEntry[]>("/api/leaderboard?limit=50"),
        ]);
        setUser(me);
        setTrees(myTrees);
        setMissions(myMissions);
        const idx = board.findIndex((e) => e.userId === me.id);
        setRank(idx >= 0 ? idx + 1 : null);
        setDisplayName(me.profile?.displayName ?? me.name);
        setCharacterName(me.profile?.characterName ?? me.name);
        setOutfitColor(me.profile?.avatar?.outfitColor ?? null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Please sign in to view your profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveCharacter = async (patch: Record<string, unknown>) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { success: boolean; message: string; data: GameUser };
      if (!json.success) throw new Error(json.message || "Could not save character.");
      setUser(json.data);
      setNotice(json.message || "Character updated.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save character.");
    } finally {
      setSaving(false);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const living = trees.filter((t) => t.isAlive).length;
  const healthy = trees.filter((t) => t.isAlive && t.health >= 70).length;
  const level = user ? levelForXp(user.xp) : 1;
  const xpInto = user ? xpIntoLevel(user.xp) : 0;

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
          <Link href="/leaderboard" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">Ranks</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-forest-deep">
          <UserIcon className="h-7 w-7 text-forest-fresh" /> My Profile
        </h1>

        {loading && <p className="mt-8 font-semibold">Loading your profile…</p>}
        {!loading && error && (
          <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <p className="font-semibold">{error}</p>
            <Link href="/login" className="mt-3 inline-block rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream">
              Sign in
            </Link>
          </div>
        )}

        {!loading && !error && user && (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold text-cream"
                    style={{ background: outfitColor ?? "#2e7d4f" }}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-lg font-bold text-forest-deep">{user.name}</p>
                    <p className="text-sm text-muted">{user.email} · {user.role}</p>
                    <p className="text-sm">
                      Level {level} · {user.xp} XP · {user.greenPoints} Green Points
                      {rank !== null && <> · Rank #{rank}</>}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-xs"><span>Progress to level {level + 1}</span><span>{xpInto}/200 XP</span></div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-black/10">
                    <div className="h-full rounded-full bg-forest-fresh" style={{ width: `${(xpInto / 200) * 100}%` }} />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                  <div className="rounded-2xl bg-forest-mint p-3"><p className="text-lg font-bold">{trees.length}</p><p className="text-xs text-muted">Trees planted</p></div>
                  <div className="rounded-2xl bg-forest-mint p-3"><p className="text-lg font-bold">{living}</p><p className="text-xs text-muted">Living</p></div>
                  <div className="rounded-2xl bg-forest-mint p-3"><p className="text-lg font-bold">{healthy}</p><p className="text-xs text-muted">Healthy (≥70%)</p></div>
                </div>
              </div>

              <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-forest-deep">My missions</h2>
                {missions.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">No missions joined yet — join one from the game.</p>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {missions.map((m) => (
                      <li key={m.id} className="rounded-xl bg-forest-mint px-3 py-2">
                        <span className="font-semibold">{m.mission?.title ?? m.missionId}</span>
                        <span className="block text-xs text-muted">
                          {m.progress}/{m.mission?.target ?? "?"} · {m.completed ? "Completed" : "In progress"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 text-xs text-muted">
                  XP is awarded server-side for planting, care, growth and recovery. A
                  per-transaction XP history view is not yet exposed by the API.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-forest-deep">Character</h2>
                {notice && <p className="mt-2 rounded-xl bg-forest-mint px-3 py-2 text-sm font-semibold text-forest-deep">{notice}</p>}
                <p className="mt-2 text-sm text-muted">
                  Character customisation is outfit colour only for now — hair, skin and outfit
                  styles are stored in the avatar model but have no editor yet.
                </p>
                <label className="mt-4 block text-sm font-semibold">
                  Display name
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 font-normal outline-none focus:border-forest"
                  />
                </label>
                <label className="mt-3 block text-sm font-semibold">
                  Character name
                  <input
                    value={characterName}
                    onChange={(e) => setCharacterName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 font-normal outline-none focus:border-forest"
                  />
                </label>
                <p className="mt-4 text-sm font-semibold">Outfit colour</p>
                <div className="mt-2 flex gap-2">
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => { setOutfitColor(c); void saveCharacter({ avatar: { outfitColor: c } }); }}
                      aria-label={`Outfit colour ${c}`}
                      className={`h-8 w-8 rounded-full border-2 shadow ${outfitColor === c ? "border-forest-deep" : "border-white"}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <button
                  onClick={() => void saveCharacter({ displayName: displayName.trim(), characterName: characterName.trim() })}
                  disabled={saving}
                  className="mt-4 w-full rounded-full bg-forest py-2.5 font-semibold text-cream hover:bg-forest-deep disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save names"}
                </button>
              </div>

              <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-forest-deep">Settings</h2>
                <button
                  onClick={toggleMute}
                  className="mt-3 flex w-full items-center justify-between rounded-xl bg-forest-mint px-3 py-2.5 text-sm font-semibold text-forest-deep"
                >
                  <span className="flex items-center gap-2">
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    Game sound
                  </span>
                  <span>{muted ? "Muted" : "On"}</span>
                </button>
                <p className="mt-2 text-xs text-muted">
                  Day / night is a manual toggle in the game (moon button, top right). There is
                  no automatic day–night cycle yet.
                </p>
                <Link href="/game" className="mt-4 inline-block rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream">
                  Back to the game
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
