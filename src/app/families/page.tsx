"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Sprout, Users } from "lucide-react";
import type { Family, GameUser } from "@/components/game/types";
import { apiGet, apiPost } from "@/components/game/types";

interface FamilyActivity {
  id: string;
  familyId: string;
  userId: string;
  action: string;
  createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  "family-created": "created the family",
  joined: "joined the family",
  left: "left the family",
};

export default function FamiliesPage() {
  const [user, setUser] = useState<GameUser | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activity, setActivity] = useState<FamilyActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const loadFamilies = useCallback(async () => {
    const data = await apiGet<Family[]>("/api/families");
    setFamilies(data);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const me = await apiGet<GameUser>("/api/auth/me");
        setUser(me);
        await loadFamilies();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Please sign in to view Tree Families.");
      } finally {
        setLoading(false);
      }
    })();
  }, [loadFamilies]);

  const selectFamily = async (id: string) => {
    setSelectedId(id);
    setNotice(null);
    try {
      const data = await apiGet<FamilyActivity[]>(`/api/families/${id}/activity`);
      setActivity(data);
    } catch (e) {
      setActivity([]);
      setNotice(e instanceof Error ? e.message : "Could not load activity.");
    }
  };

  const createFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const { data, message } = await apiPost<Family>("/api/families", {
        name: name.trim(),
        description: description.trim(),
      });
      setNotice(message);
      setName("");
      setDescription("");
      await loadFamilies();
      await selectFamily(data.id);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not create the family.");
    } finally {
      setBusy(false);
    }
  };

  const joinFamily = async (id: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const { message } = await apiPost(`/api/families/${id}/join`, {});
      setNotice(message);
      await loadFamilies();
      await selectFamily(id);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not join the family.");
    } finally {
      setBusy(false);
    }
  };

  const leaveFamily = async (id: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const { message } = await apiPost(`/api/families/${id}/leave`, {});
      setNotice(message);
      await loadFamilies();
      setSelectedId(null);
      setActivity([]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not leave the family.");
    } finally {
      setBusy(false);
    }
  };

  const selected = selectedId ? families.find((f) => f.id === selectedId) ?? null : null;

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
          <Link href="/leaderboard" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">Ranks</Link>
          <Link href="/profile" className="rounded-full border border-forest/20 px-4 py-2 text-forest-deep">Profile</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-forest-deep">
          <Users className="h-7 w-7 text-forest-fresh" /> Tree Families
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          A Tree Family is a group of players growing a shared green environment together. Create
          one, join one, and watch the family activity feed.
        </p>

        {loading && <p className="mt-8 font-semibold">Loading families…</p>}
        {!loading && error && (
          <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <p className="font-semibold">{error}</p>
            <Link href="/login" className="mt-3 inline-block rounded-full bg-forest px-4 py-2 text-sm font-semibold text-cream">
              Sign in
            </Link>
          </div>
        )}

        {!loading && !error && user && (
          <div className="mt-8 grid gap-6 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-3">
              {notice && (
                <p className="rounded-2xl bg-forest-mint p-3 text-sm font-semibold text-forest-deep">{notice}</p>
              )}
              {families.length === 0 && <p className="text-muted">No families yet — create the first one.</p>}
              {families.map((f) => (
                <div
                  key={f.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => void selectFamily(f.id)}
                  onKeyDown={(e) => { if (e.key === "Enter") void selectFamily(f.id); }}
                  className={`block w-full cursor-pointer rounded-3xl border p-5 text-left shadow-sm transition-colors ${
                    selectedId === f.id ? "border-forest bg-white ring-2 ring-forest/30" : "border-forest/10 bg-white hover:border-forest/30"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-bold text-forest-deep">{f.name}</span>
                    <span className="shrink-0 rounded-full bg-forest-mint px-2.5 py-1 text-xs font-semibold text-forest-deep">
                      {f.memberCount} member{f.memberCount === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-muted">{f.description || "No description yet."}</span>
                  <span className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); void joinFamily(f.id); }}
                      className="rounded-full bg-forest px-3 py-1.5 text-xs font-semibold text-cream"
                    >
                      Join
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); void leaveFamily(f.id); }}
                      className="rounded-full border border-forest/20 px-3 py-1.5 text-xs font-semibold text-forest-deep"
                    >
                      Leave
                    </button>
                  </span>
                </div>
              ))}

              {selected && (
                <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
                  <h2 className="font-bold text-forest-deep">Activity — {selected.name}</h2>
                  {activity.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">No activity recorded yet for this family.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {activity.map((a) => (
                        <li key={a.id} className="rounded-xl bg-forest-mint px-3 py-2">
                          <span className="font-semibold">{a.userId}</span> {ACTION_LABELS[a.action] ?? a.action}
                          <span className="block text-xs text-muted">{new Date(a.createdAt).toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-xs text-muted">
                    Activity shows member ids as stored by the server; names are not yet exposed
                    on the activity feed.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <form onSubmit={createFamily} className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-forest-deep">Create a Tree Family</h2>
                <p className="mt-1 text-sm text-muted">Signed in as {user.name}.</p>
                <label className="mt-4 block text-sm font-semibold">
                  Family name
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={3}
                    required
                    placeholder="e.g. Dhaka Green Family"
                    className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 font-normal outline-none focus:border-forest"
                  />
                </label>
                <label className="mt-3 block text-sm font-semibold">
                  Description
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What will your family grow together?"
                    className="mt-1 w-full rounded-xl border border-forest/20 bg-cream px-3 py-2 font-normal outline-none focus:border-forest"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy || !name.trim()}
                  className="mt-4 w-full rounded-full bg-forest py-2.5 font-semibold text-cream hover:bg-forest-deep disabled:opacity-50"
                >
                  {busy ? "Creating…" : "Create family"}
                </button>
              </form>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
