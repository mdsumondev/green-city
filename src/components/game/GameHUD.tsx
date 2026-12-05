"use client";

import type { ReactNode } from "react";
import {
  Bell,
  Building2,
  Coins,
  Droplets,
  Leaf,
  Sprout,
  Star,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Users,
  Map as MapIcon,
  ListChecks,
  X,
  Navigation,
  Trophy,
} from "lucide-react";
import type { Family, GameStats, GameUser, LeaderboardEntry, Mission, Region, Weather } from "./types";
import { levelForXp, xpIntoLevel } from "./types";

export function Bar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-black/15">
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

export function TopBar({
  user,
  stats,
  seedCount,
  cityName,
  muted,
  night,
  follow,
  onToggleMute,
  onToggleNight,
  onToggleFollow,
  onOpenPanel,
}: {
  user: GameUser;
  stats: GameStats | null;
  seedCount: number;
  cityName: string | null;
  muted: boolean;
  night: boolean;
  follow: boolean;
  onToggleMute: () => void;
  onToggleNight: () => void;
  onToggleFollow: () => void;
  onOpenPanel: (panel: "missions" | "leaderboard" | "notifications" | "shop") => void;
}) {
  const level = levelForXp(user.xp);
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2 sm:p-3">
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-forest-deep/90 px-3 py-2 text-cream shadow-lg backdrop-blur">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-fresh text-lg font-bold">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="leading-tight">
          <p className="flex items-center gap-1 text-sm font-bold">
            <Star className="h-3 w-3" /> {level}
          </p>
          <p className="text-[11px] text-cream/80">{xpIntoLevel(user.xp)}/200 XP</p>
        </div>
        {cityName && (
          <span className="ml-1 flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-xs font-semibold" title="Your city">
            <Building2 className="h-3.5 w-3.5" /> {cityName}
          </span>
        )}
        <div className="ml-1 hidden items-center gap-3 text-sm sm:flex">
          <span className="flex items-center gap-1" title="Green Points">
            <Coins className="h-4 w-4 text-yellow-300" /> {user.greenPoints}
          </span>
          <span className="flex items-center gap-1" title="Seeds">
            <Sprout className="h-4 w-4 text-green-300" /> {seedCount}
          </span>
          <span className="flex items-center gap-1" title="Living trees">
            <Leaf className="h-4 w-4 text-green-300" /> {stats?.totalTrees ?? 0}
          </span>
        </div>
      </div>
      <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5">
        <button onClick={() => onOpenPanel("notifications")} className="rounded-full bg-white/90 p-2 shadow" aria-label="Notifications" title="Notifications">
          <Bell className="h-4 w-4 text-forest-deep" />
        </button>
        <button onClick={() => onOpenPanel("missions")} className="rounded-full bg-white/90 p-2 shadow" aria-label="Missions" title="Missions">
          <ListChecks className="h-4 w-4 text-forest-deep" />
        </button>
        <button onClick={() => onOpenPanel("leaderboard")} className="rounded-full bg-white/90 p-2 shadow" aria-label="Leaderboard" title="Leaderboard">
          <Trophy className="h-4 w-4 text-forest-deep" />
        </button>
        <button onClick={onToggleFollow} className={`rounded-full p-2 shadow ${follow ? "bg-forest text-cream" : "bg-white/90"}`} aria-label="Follow character" title="Follow character">
          <Navigation className="h-4 w-4" />
        </button>
        <button onClick={onToggleNight} className="rounded-full bg-white/90 p-2 shadow" aria-label="Day / night" title="Day / night">
          {night ? <Sun className="h-4 w-4 text-forest-deep" /> : <Moon className="h-4 w-4 text-forest-deep" />}
        </button>
        <button onClick={onToggleMute} className="rounded-full bg-white/90 p-2 shadow" aria-label="Sound on / off" title="Sound on / off">
          {muted ? <VolumeX className="h-4 w-4 text-forest-deep" /> : <Volume2 className="h-4 w-4 text-forest-deep" />}
        </button>
      </div>
    </header>
  );
}

export function Panel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex max-h-[70vh] flex-col overflow-hidden rounded-2xl bg-white/95 shadow-xl backdrop-blur">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <h3 className="font-bold text-forest-deep">{title}</h3>
        <button onClick={onClose} aria-label="Close panel" className="rounded-full p-1 hover:bg-black/5">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="overflow-y-auto p-3">{children}</div>
    </div>
  );
}

export function LeftPanelContent({
  missions,
  families,
  regions,
  weather,
  stats,
  onJoinMission,
  onJoinFamily,
}: {
  missions: Mission[];
  families: Family[];
  regions: Region[];
  weather: Weather | null;
  stats: GameStats | null;
  onJoinMission: (id: string) => void;
  onJoinFamily: (id: string) => void;
}) {
  const living = stats?.totalTrees ?? 0;
  const greenPct = Math.min(100, Math.round((living / 50) * 100));
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h4 className="mb-2 flex items-center gap-1 font-semibold text-forest-deep">
          <ListChecks className="h-4 w-4" /> Missions &amp; daily tasks
        </h4>
        {missions.length === 0 && <p className="text-muted">No missions yet.</p>}
        {missions.map((m) => (
          <div key={m.id} className="mb-2 rounded-xl bg-forest-mint p-2.5">
            <p className="font-semibold">{m.title}</p>
            <p className="text-xs text-muted">{m.description}</p>
            <div className="mt-1 flex items-center justify-between text-xs">
              <span>
                +{m.rewardXp} XP · +{m.rewardPoints} pts · target {m.target}
              </span>
              <button onClick={() => onJoinMission(m.id)} className="rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-cream">
                Join
              </button>
            </div>
          </div>
        ))}
      </section>
      <section>
        <h4 className="mb-2 font-semibold text-forest-deep">World progress — Bangladesh</h4>
        <div className="rounded-xl bg-forest-mint p-2.5">
          <p className="text-xs text-muted">
            {living} living trees · {stats?.co2KgPerYear ?? 0} kg CO₂ / year
          </p>
          <div className="mt-2">
            <Bar value={greenPct} color="#4f9b61" />
          </div>
          <p className="mt-1 text-xs">{greenPct}% towards a greener Bangladesh (50 living trees = first milestone)</p>
          {weather && (
            <p className="mt-1 flex items-center gap-1 text-xs">
              <Droplets className="h-3 w-3" /> Weather in {weather.regionId}: {weather.condition}
              {weather.waterBonusMm ? ` · +${weather.waterBonusMm}mm water` : ""}
            </p>
          )}
        </div>
      </section>
      <section>
        <h4 className="mb-2 flex items-center gap-1 font-semibold text-forest-deep">
          <Users className="h-4 w-4" /> Tree Families
        </h4>
        {families.length === 0 && <p className="text-muted">No families yet — create one from the shop panel.</p>}
        {families.map((f) => (
          <div key={f.id} className="mb-2 flex items-center justify-between rounded-xl bg-forest-mint p-2.5">
            <div>
              <p className="font-semibold">{f.name}</p>
              <p className="text-xs text-muted">{f.memberCount} members</p>
            </div>
            <button onClick={() => onJoinFamily(f.id)} className="rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-cream">
              Join
            </button>
          </div>
        ))}
      </section>
      <section>
        <h4 className="mb-2 flex items-center gap-1 font-semibold text-forest-deep">
          <MapIcon className="h-4 w-4" /> Regions
        </h4>
        {regions.map((r) => (
          <div key={r.id} className="mb-1.5 flex items-center justify-between rounded-lg bg-cream px-2.5 py-1.5 text-xs">
            <span className="font-semibold">{r.division}</span>
            <span className="text-muted">
              {r.healthyTrees}/{r.totalTrees} healthy · score {r.greenScore}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}

export function LeaderboardPanel({ entries, meId }: { entries: LeaderboardEntry[]; meId: string }) {
  return (
    <div className="space-y-1.5 text-sm">
      {entries.length === 0 && <p className="text-muted">No rankings yet — plant your first tree!</p>}
      {entries.map((e, i) => (
        <div
          key={e.userId}
          className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${e.userId === meId ? "bg-forest text-cream" : "bg-cream"}`}
        >
          <span className="font-semibold">
            #{i + 1} {e.name}
          </span>
          <span className="text-xs">
            {e.livingTrees} trees · {e.xp} XP
          </span>
        </div>
      ))}
    </div>
  );
}
