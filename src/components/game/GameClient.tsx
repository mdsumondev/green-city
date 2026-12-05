"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Droplets,
  FlaskConical,
  Leaf,
  Scissors,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Eye,
  Apple,
  Coins,
  ListChecks,
  Building2,
  Check,
  Trophy,
} from "lucide-react";
import { Bar, LeaderboardPanel, LeftPanelContent, Panel, TopBar } from "./GameHUD";
import { Tutorial } from "./Tutorial";
import { POND_POSITION } from "./GameScene";
import { sfx, isMuted, setMuted } from "./sound";
import { DISEASES } from "@/lib/game-engine";
import type {
  CareAction,
  CharAction,
  Family,
  GameNotification,
  GameSpecies,
  GameStats,
  GameTree,
  GameUser,
  InventoryLine,
  LeaderboardEntry,
  Mission,
  Plot,
  Region,
  Weather,
} from "./types";
import { apiGet, apiPost, greenPercent, levelForXp, speciesIdFromSeedKey } from "./types";

const Scene = dynamic(() => import("./GameScene").then((m) => ({ default: m.GameScene })), { ssr: false });

type PanelKind = "missions" | "leaderboard" | "notifications" | "shop" | null;

interface Toast {
  id: number;
  text: string;
  kind: "ok" | "error";
}

interface PendingAction {
  kind: "care" | "plant" | "fetch";
  action?: CareAction;
  treeId?: string;
  speciesId?: string;
  plot?: Plot;
}

const OUTFIT_COLORS = ["#2e7d4f", "#3a7bd5", "#b5542e", "#7a4a8a", "#c9a227", "#d94f70"];

/** Coins earned when fruit is harvested and sold. Mirrors HARVEST_GREEN_POINTS in lib/data. */
const SELL_COINS = 25;

export function GameClient() {
  const [user, setUser] = useState<GameUser | null>(null);
  const userRef = useRef<GameUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const [trees, setTrees] = useState<GameTree[]>([]);
  const [species, setSpecies] = useState<GameSpecies[]>([]);
  const [inventory, setInventory] = useState<InventoryLine[]>([]);
  const [shop, setShop] = useState<{ itemKey: string; name: string; price: number; category: string; description: string }[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [stats, setStats] = useState<GameStats | null>(null);
  const [notifications, setNotifications] = useState<GameNotification[]>([]);
  const [selectedTree, setSelectedTree] = useState<GameTree | null>(null);
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);
  const [plantSpeciesId, setPlantSpeciesId] = useState<string | null>(null);
  const [charTarget, setCharTarget] = useState<{ x: number; z: number } | null>(null);
  const [charAction, setCharAction] = useState<CharAction>("idle");
  const [pending, setPending] = useState<PendingAction | null>(null);
  const pendingRef = useRef<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [panel, setPanel] = useState<PanelKind>(null);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [muted, setMutedState] = useState(isMuted());
  const [night, setNight] = useState(false);
  const [follow, setFollow] = useState(false);
  const [seedPickerOpen, setSeedPickerOpen] = useState(false);
  const [cityName, setCityName] = useState<string | null>(null);
  const [cityPromptOpen, setCityPromptOpen] = useState(false);
  const [cityInput, setCityInput] = useState("");
  const [cityDismissed, setCityDismissed] = useState(false);
  const toastId = useRef(0);

  const toast = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const setUserBoth = useCallback((u: GameUser | null) => {
    userRef.current = u;
    setUser(u);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiGet<GameUser>("/api/auth/me");
      setUserBoth(me);
    } catch {
      /* session expired — guest flow re-creates it on reload */
    }
  }, [setUserBoth]);

  /** Only the player's own trees belong on their land — a guest starts empty. */
  const loadWorld = useCallback(async (ownerId: string) => {
    const results = await Promise.allSettled([
      apiGet<GameTree[]>(`/api/trees?limit=100&ownerId=${ownerId}`),
      apiGet<GameSpecies[]>("/api/species"),
      apiGet<InventoryLine[]>("/api/inventory"),
      apiGet<typeof shop>("/api/shop"),
      apiGet<Mission[]>("/api/missions"),
      apiGet<Family[]>("/api/families"),
      apiGet<Region[]>("/api/regions"),
      apiGet<Weather>("/api/weather?regionId=dhaka"),
      apiGet<LeaderboardEntry[]>("/api/leaderboard?limit=10"),
      apiGet<GameStats>("/api/stats"),
      apiGet<GameNotification[]>("/api/notifications"),
    ]);
    const pick = <T,>(i: number, fallback: T): T =>
      results[i].status === "fulfilled" ? (results[i] as PromiseFulfilledResult<T>).value : fallback;
    const allTrees = pick(0, [] as GameTree[]);
    setTrees(allTrees.filter((t) => t.ownerId === ownerId));
    setSpecies(pick(1, []));
    setInventory(pick(2, []));
    setShop(pick(3, []));
    setMissions(pick(4, []));
    setFamilies(pick(5, []));
    setRegions(pick(6, []));
    setWeather(pick(7, null));
    setLeaderboard(pick(8, []));
    setStats(pick(9, null));
    setNotifications(pick(10, []));
  }, []);

  // Guest mode: no login screen. Try the session; if there is none, create a
  // guest player on the server and keep playing. The guest id is also kept in
  // localStorage so the client knows who is playing.
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      if (!canvas.getContext("webgl2") && !canvas.getContext("webgl")) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
    try {
      setCityName(localStorage.getItem("gc_city_name"));
    } catch {
      /* ignore */
    }
    (async () => {
      try {
        let me: GameUser;
        try {
          me = await apiGet<GameUser>("/api/auth/me");
        } catch {
          await apiPost("/api/auth/guest", {});
          me = await apiGet<GameUser>("/api/auth/me");
        }
        setUserBoth(me);
        try {
          localStorage.setItem("gc_guest_id", me.id);
        } catch {
          /* ignore */
        }
        await loadWorld(me.id);
      } catch {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [loadWorld, setUserBoth]);

  const refreshTrees = useCallback(async () => {
    const ownerId = userRef.current?.id;
    if (!ownerId) return;
    try {
      const list = await apiGet<GameTree[]>(`/api/trees?limit=100&ownerId=${ownerId}`);
      const mine = list.filter((t) => t.ownerId === ownerId);
      setTrees(mine);
      const sel = selectedTree ? mine.find((t) => t.id === selectedTree.id) ?? null : null;
      setSelectedTree(sel);
    } catch {
      /* keep old trees */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTree?.id]);

  const livingTrees = trees.filter((t) => t.isAlive).length;

  // When the settlement reaches town stage, ask once for its name.
  useEffect(() => {
    if (livingTrees >= 6 && !cityName && !cityDismissed && !cityPromptOpen) {
      setCityPromptOpen(true);
    }
  }, [livingTrees, cityName, cityDismissed, cityPromptOpen]);

  const saveCityName = () => {
    const name = cityInput.trim().slice(0, 24);
    if (!name) return;
    try {
      localStorage.setItem("gc_city_name", name);
    } catch {
      /* ignore */
    }
    setCityName(name);
    setCityPromptOpen(false);
    sfx.success();
    toast(`${name} — your city!`);
  };

  const setPendingAction = (p: PendingAction | null) => {
    pendingRef.current = p;
    setPending(p);
  };

  /** Runs when the character arrives at the target: perform the queued action. */
  const handleArrived = useCallback(async () => {
    const p = pendingRef.current;
    if (!p || busy) return;
    // Water comes from the pond: fill the pot here, then walk to the tree.
    if (p.kind === "fetch" && p.action && p.treeId) {
      setPendingAction(null);
      setCharAction("fetching");
      sfx.water();
      await new Promise((r) => window.setTimeout(r, 900));
      const tree = trees.find((t) => t.id === p.treeId);
      if (!tree) {
        setCharAction("idle");
        return;
      }
      setCharAction("walking");
      setCharTarget({ x: tree.plantingPosition.x + 1.2, z: tree.plantingPosition.z + 1.2 });
      setPendingAction({ kind: "care", action: p.action, treeId: p.treeId });
      return;
    }
    setPendingAction(null);
    setBusy(true);
    try {
      if (p.kind === "plant" && p.speciesId && p.plot) {
        setCharAction("digging");
        sfx.dig();
        await new Promise((r) => window.setTimeout(r, 900));
        setCharAction("planting");
        sfx.plant();
        const { data, message } = await apiPost<GameTree>("/api/trees", {
          speciesId: p.speciesId,
          x: p.plot.x,
          z: p.plot.z,
          regionId: "dhaka",
        });
        setSelectedPlot(null);
        setPlantSpeciesId(null);
        setSeedPickerOpen(false);
        await refreshTrees();
        await refreshUser();
        setCharAction("celebrating");
        sfx.success();
        toast(`${message} (+20 XP)`);
        if (data) setSelectedTree(data);
      } else if (p.kind === "care" && p.action && p.treeId) {
        const action = p.action;
        setCharAction(action === "water" ? "watering" : action === "treat" ? "treating" : action === "harvest" ? "celebrating" : "digging");
        if (action === "water") sfx.water();
        if (action === "harvest") sfx.harvest();
        if (action === "treat") sfx.dig();
        await new Promise((r) => window.setTimeout(r, 900));
        const path = `/api/trees/${p.treeId}/${action}`;
        let body: unknown = undefined;
        if (action === "treat") {
          const tree = trees.find((t) => t.id === p.treeId);
          const disease = DISEASES.find((d) => d.id === tree?.diseaseStatus);
          body = { medicine: disease?.medicine ?? "neem-oil" };
        }
        const { data, message } = await apiPost<{ tree?: GameTree; xpEarned?: number }>(path, body);
        await refreshTrees();
        await refreshUser();
        setCharAction("celebrating");
        if (action !== "inspect") sfx.success();
        const xp = data?.xpEarned;
        // Harvest = fruit sold for coins.
        toast(action === "harvest" ? `${message} (+${xp ?? 0} XP · +${SELL_COINS} coins)` : xp ? `${message} (+${xp} XP)` : message);
        if (data?.tree) setSelectedTree(data.tree);
      }
    } catch (e) {
      sfx.error();
      toast(e instanceof Error ? e.message : "Action failed.", "error");
    } finally {
      setBusy(false);
      window.setTimeout(() => setCharAction((a) => (a === "celebrating" ? "idle" : a)), 1200);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, trees, refreshTrees, refreshUser, toast]);

  const startCare = (action: CareAction) => {
    if (!selectedTree || busy) return;
    sfx.click();
    setCharAction("walking");
    if (action === "water") {
      // First walk to the pond and fetch water.
      setCharTarget({ x: POND_POSITION.x + 2.5, z: POND_POSITION.z + 2.5 });
      setPendingAction({ kind: "fetch", action, treeId: selectedTree.id });
      return;
    }
    setCharTarget({ x: selectedTree.plantingPosition.x + 1.2, z: selectedTree.plantingPosition.z + 1.2 });
    setPendingAction({ kind: "care", action, treeId: selectedTree.id });
  };

  const chooseSpeciesForPlot = (speciesId: string) => {
    if (!selectedPlot || busy) return;
    setPlantSpeciesId(speciesId);
    setCharAction("walking");
    setCharTarget({ x: selectedPlot.x + 1.2, z: selectedPlot.z + 1.2 });
    setPendingAction({ kind: "plant", speciesId, plot: selectedPlot });
    setSeedPickerOpen(false);
  };

  const seedLines = inventory.filter((l) => l.itemKey.startsWith("seed:") && l.quantity > 0);
  const seedCount = seedLines.reduce((a, l) => a + l.quantity, 0);

  const buyItem = async (itemKey: string) => {
    try {
      const { message } = await apiPost("/api/shop", { itemKey });
      await refreshUser();
      const inv = await apiGet<InventoryLine[]>("/api/inventory");
      setInventory(inv);
      sfx.success();
      toast(message);
    } catch (e) {
      sfx.error();
      toast(e instanceof Error ? e.message : "Purchase failed.", "error");
    }
  };

  const joinMission = async (id: string) => {
    try {
      const { message } = await apiPost("/api/missions", { missionId: id });
      toast(message);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not join mission.", "error");
    }
  };

  const joinFamily = async (id: string) => {
    try {
      const { message } = await apiPost(`/api/families/${id}/join`, {});
      toast(message);
      const fams = await apiGet<Family[]>("/api/families");
      setFamilies(fams);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not join family.", "error");
    }
  };

  const changeOutfit = async (color: string) => {
    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: { outfitColor: color } }),
      });
      toast("Outfit updated.");
    } catch {
      toast("Could not update outfit.", "error");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#e8c88a] text-[#5a4632]">
        <Sprout className="h-12 w-12 animate-pulse text-forest" />
      </main>
    );
  }

  if (!webglOk) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-forest-deep px-6 text-center text-cream">
        <Leaf className="h-12 w-12 text-forest-fresh" />
        <h1 className="mt-4 text-2xl font-bold">3D is not available on this device</h1>
        <p className="mt-2 max-w-md text-cream/80">
          Green City needs WebGL. Please try a modern browser with hardware acceleration enabled.
        </p>
      </main>
    );
  }

  if (loadError || !user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#e8c88a] px-6 text-center text-[#5a4632]">
        <Sprout className="h-12 w-12 text-forest" />
        <p className="mt-4 font-semibold">Could not start the game.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-full bg-forest px-5 py-2.5 font-semibold text-cream"
        >
          Try again
        </button>
      </main>
    );
  }

  const selectedSpecies = selectedTree?.species ?? species.find((s) => s.id === selectedTree?.speciesId) ?? null;

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#e8c88a]">
      <div className="absolute inset-0">
        <Scene
          trees={trees}
          selectedTreeId={selectedTree?.id ?? null}
          selectedPlot={selectedPlot}
          charTarget={charTarget}
          charAction={charAction}
          onArrived={handleArrived}
          onSelectTree={(t) => {
            sfx.click();
            setSelectedTree(t);
            setSelectedPlot(null);
          }}
          onSelectPlot={(p) => {
            sfx.click();
            setSelectedPlot(p);
            setSelectedTree(null);
            setSeedPickerOpen(true);
          }}
          onGroundClick={() => {
            setSelectedTree(null);
            setSelectedPlot(null);
          }}
          weatherCondition={weather?.condition ?? "sunny"}
          night={night}
          follow={follow}
        />
      </div>

      <TopBar
        user={user}
        stats={stats}
        seedCount={seedCount}
        cityName={cityName}
        muted={muted}
        night={night}
        follow={follow}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          setMutedState(next);
        }}
        onToggleNight={() => setNight((n) => !n)}
        onToggleFollow={() => setFollow((f) => !f)}
        onOpenPanel={(p) => setPanel(p)}
      />

      {/* Left panel — desktop; collapsible via its X, reopenable from the rail. Drawer on mobile */}
      {leftPanelOpen ? (
        <aside className="absolute left-3 top-20 z-20 hidden w-72 md:block">
          <Panel title="Missions · Family · Bangladesh" onClose={() => setLeftPanelOpen(false)}>
            <LeftPanelContent
              missions={missions}
              families={families}
              regions={regions}
              weather={weather}
              stats={stats}
              onJoinMission={joinMission}
              onJoinFamily={joinFamily}
            />
          </Panel>
        </aside>
      ) : (
        <button
          onClick={() => setLeftPanelOpen(true)}
          aria-label="Show missions, family and Bangladesh panel"
          title="Show missions, family and Bangladesh panel"
          className="absolute left-3 top-20 z-20 hidden rounded-full bg-white/90 p-2 shadow md:block"
        >
          <ListChecks className="h-4 w-4 text-forest-deep" />
        </button>
      )}

      {/* Floating panels — icon buttons only, no page navigation */}
      {panel && (
        <div className="absolute inset-x-2 bottom-28 z-30 sm:inset-x-auto sm:left-3 sm:top-20 sm:bottom-auto sm:w-80">
          {panel === "missions" ? (
            <Panel title="Missions" onClose={() => setPanel(null)}>
              <LeftPanelContent
                missions={missions}
                families={families}
                regions={regions}
                weather={weather}
                stats={stats}
                onJoinMission={joinMission}
                onJoinFamily={joinFamily}
              />
            </Panel>
          ) : panel === "leaderboard" ? (
            <Panel title="Leaderboard" onClose={() => setPanel(null)}>
              <LeaderboardPanel entries={leaderboard} meId={user.id} />
            </Panel>
          ) : panel === "notifications" ? (
            <Panel title="Notifications" onClose={() => setPanel(null)}>
              {notifications.length === 0 && <p className="text-sm text-muted">No notifications yet.</p>}
              {notifications.map((n) => (
                <div key={n.id} className="mb-2 rounded-xl bg-forest-mint p-2.5 text-sm">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-xs text-muted">{n.body}</p>
                </div>
              ))}
            </Panel>
          ) : (
            <Panel title="Shop" onClose={() => setPanel(null)}>
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-1 text-muted">
                  <Coins className="h-4 w-4" /> {user.greenPoints}
                </p>
                {shop.map((item) => (
                  <div key={item.itemKey} className="flex items-center justify-between rounded-xl bg-forest-mint p-2.5">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-muted">{item.description}</p>
                    </div>
                    <button
                      onClick={() => buyItem(item.itemKey)}
                      className="flex shrink-0 items-center gap-1 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-cream"
                    >
                      <Coins className="h-3 w-3" /> {item.price}
                    </button>
                  </div>
                ))}
                <div>
                  <p className="mt-3 font-semibold text-forest-deep">Outfit</p>
                  <div className="mt-1 flex gap-2">
                    {OUTFIT_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => changeOutfit(c)}
                        aria-label={`Outfit colour ${c}`}
                        className="h-7 w-7 rounded-full border-2 border-white shadow"
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* Right panel — selected tree, icon actions */}
      {selectedTree && (
        <aside className="absolute inset-x-2 bottom-28 z-20 sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-20 sm:w-80">
          <Panel title={selectedSpecies?.name ?? "Tree"} onClose={() => setSelectedTree(null)}>
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-semibold">{selectedTree.stageName ?? `Stage ${selectedTree.growthStage}`}</span>
                {" · "}
                {selectedTree.healthLabel ?? (selectedTree.isAlive ? "Healthy" : "Dead")}
                {selectedTree.diseaseStatus !== "none" && (
                  <span className="ml-1 rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-semibold text-yellow-800">
                    {selectedTree.diseaseStatus}
                  </span>
                )}
              </p>
              <div>
                <div className="flex justify-between text-xs"><span>Health</span><span>{Math.round(selectedTree.health)}%</span></div>
                <Bar value={selectedTree.health} color="#4f9b61" />
              </div>
              <div>
                <div className="flex justify-between text-xs"><span>Water</span><span>{Math.round(selectedTree.waterLevel)}%</span></div>
                <Bar value={selectedTree.waterLevel} color="#3a7bd5" />
              </div>
              <div>
                <div className="flex justify-between text-xs"><span>Food</span><span>{Math.round(selectedTree.nutritionLevel)}%</span></div>
                <Bar value={selectedTree.nutritionLevel} color="#c9a227" />
              </div>
              <div>
                <div className="flex justify-between text-xs"><span>Growth</span><span>{Math.round(selectedTree.growthProgress)}%</span></div>
                <Bar value={selectedTree.growthProgress} color="#2e7d4f" />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button disabled={busy} onClick={() => startCare("water")} title="Water — fetch from the pond first" aria-label="Water" className="flex flex-col items-center gap-1 rounded-xl bg-blue-100 px-2 py-2 font-semibold text-blue-900 disabled:opacity-50">
                  <Droplets className="h-5 w-5" />
                </button>
                <button disabled={busy} onClick={() => startCare("fertilize")} title="Fertilize" aria-label="Fertilize" className="flex flex-col items-center gap-1 rounded-xl bg-amber-100 px-2 py-2 font-semibold text-amber-900 disabled:opacity-50">
                  <FlaskConical className="h-5 w-5" />
                </button>
                <button disabled={busy} onClick={() => startCare("inspect")} title="Inspect" aria-label="Inspect" className="flex flex-col items-center gap-1 rounded-xl bg-slate-100 px-2 py-2 font-semibold text-slate-800 disabled:opacity-50">
                  <Eye className="h-5 w-5" />
                </button>
                <button disabled={busy || selectedTree.diseaseStatus === "none"} onClick={() => startCare("treat")} title="Treat" aria-label="Treat" className="flex flex-col items-center gap-1 rounded-xl bg-rose-100 px-2 py-2 font-semibold text-rose-900 disabled:opacity-50">
                  <Stethoscope className="h-5 w-5" />
                </button>
                <button disabled={busy} onClick={() => startCare("prune")} title="Prune" aria-label="Prune" className="flex flex-col items-center gap-1 rounded-xl bg-green-100 px-2 py-2 font-semibold text-green-900 disabled:opacity-50">
                  <Scissors className="h-5 w-5" />
                </button>
                <button disabled={busy} onClick={() => startCare("harvest")} title="Harvest & sell fruit" aria-label="Harvest and sell" className="flex flex-col items-center gap-1 rounded-xl bg-orange-100 px-2 py-2 font-semibold text-orange-900 disabled:opacity-50">
                  <Apple className="h-5 w-5" />
                </button>
              </div>
              <p className="text-xs text-muted">
                {busy ? "Working…" : "Growth is decided by the server — never instant."}
              </p>
            </div>
          </Panel>
        </aside>
      )}

      {/* Seed picker when a plot is selected */}
      {selectedPlot && seedPickerOpen && (
        <div className="absolute inset-x-2 bottom-28 z-30 mx-auto max-w-md sm:bottom-24">
          <Panel title="Plant" onClose={() => { setSelectedPlot(null); setSeedPickerOpen(false); }}>
            {seedLines.length === 0 && (
              <p className="text-sm text-muted">No seeds — buy some in the shop.</p>
            )}
            <div className="grid grid-cols-2 gap-2">
              {seedLines.map((line) => {
                const sp = species.find((s) => s.id === speciesIdFromSeedKey(line.itemKey));
                return (
                  <button
                    key={line.itemKey}
                    disabled={busy}
                    onClick={() => chooseSpeciesForPlot(sp?.id ?? speciesIdFromSeedKey(line.itemKey))}
                    className="rounded-xl bg-forest-mint p-3 text-left hover:bg-forest/10 disabled:opacity-50"
                  >
                    <p className="flex items-center gap-1 font-semibold">
                      <Sprout className="h-4 w-4 text-forest-fresh" /> {sp?.name ?? line.item?.name ?? line.itemKey}
                    </p>
                    <p className="text-xs text-muted">×{line.quantity}</p>
                  </button>
                );
              })}
            </div>
            <button onClick={() => setPanel("shop")} className="mt-3 inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1.5 text-xs font-semibold text-cream">
              <ShoppingBag className="h-3 w-3" /> Shop
            </button>
          </Panel>
        </div>
      )}

      {/* City-name prompt — once, when the settlement reaches town stage */}
      {cityPromptOpen && (
        <div className="absolute inset-x-2 bottom-28 z-30 mx-auto max-w-md sm:bottom-24">
          <Panel
            title="Name your city"
            onClose={() => {
              setCityPromptOpen(false);
              setCityDismissed(true);
            }}
          >
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 shrink-0 text-forest" />
              <input
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveCityName();
                }}
                placeholder="City name…"
                maxLength={24}
                autoFocus
                className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm outline-none focus:border-forest"
              />
              <button
                onClick={saveCityName}
                disabled={!cityInput.trim()}
                aria-label="Save city name"
                className="rounded-full bg-forest p-2.5 text-cream disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          </Panel>
        </div>
      )}

      {/* Bottom bar — icons only */}
      <footer className="absolute inset-x-0 bottom-0 z-20">
        <div className="mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto px-2 pb-2 sm:justify-center">
          {seedLines.slice(0, 5).map((line) => {
            const sp = species.find((s) => s.id === speciesIdFromSeedKey(line.itemKey));
            return (
              <button
                key={line.itemKey}
                onClick={() => {
                  sfx.click();
                  setSeedPickerOpen(true);
                  toast(`Tap a dry plot to plant ${sp?.name ?? "a seed"}.`);
                }}
                title={sp?.name ?? "Seed"}
                aria-label={`Plant ${sp?.name ?? "seed"}`}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-semibold text-forest-deep shadow"
              >
                <Sprout className="h-4 w-4 text-forest-fresh" /> ×{line.quantity}
              </button>
            );
          })}
          <button onClick={() => setPanel("shop")} aria-label="Shop" title="Shop" className="flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-3 py-2 text-xs font-semibold text-cream shadow">
            <ShoppingBag className="h-4 w-4" />
          </button>
          <button onClick={() => setPanel("leaderboard")} aria-label="Leaderboard" title="Leaderboard" className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-semibold text-forest-deep shadow">
            <Trophy className="h-4 w-4 text-forest-fresh" />
          </button>
          <span className="hidden shrink-0 items-center gap-1 rounded-full bg-forest-deep/80 px-3 py-2 text-xs text-cream sm:flex">
            <Leaf className="h-3 w-3" /> {livingTrees} · {greenPercent(livingTrees)}% green
          </span>
        </div>
      </footer>

      {/* Toasts */}
      <div className="pointer-events-none absolute left-1/2 top-16 z-40 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-1.5 px-3">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-full px-4 py-2 text-sm font-semibold shadow-lg ${t.kind === "error" ? "bg-red-600 text-white" : "bg-forest-deep text-cream"}`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {busy && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
          {charAction === "walking" ? "Walking…" : charAction === "fetching" ? "Fetching water…" : charAction === "watering" ? "Watering…" : charAction === "digging" ? "Digging…" : charAction === "planting" ? "Planting…" : charAction === "treating" ? "Treating…" : "Working…"}
        </div>
      )}

      <Tutorial onDone={() => undefined} />
    </main>
  );
}
