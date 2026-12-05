"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import type { Region } from "./types";
import { apiGet } from "./types";

/**
 * Stylised schematic map of Bangladesh.
 *
 * Positions below are schematic layout positions for the 2.5D map only —
 * they are NOT real geographic coordinates. The map never claims to draw
 * real administrative boundaries; it shows the eight divisions as
 * clickable tiles arranged roughly like Bangladesh, with live data from
 * /api/regions and /api/regions/[division].
 */

export interface RegionProgress {
  division: string;
  totalTrees: number;
  healthyTrees: number;
  greenCoverage: number;
}

const SCHEMATIC: Record<string, { left: string; top: string; w: string }> = {
  rangpur: { left: "36%", top: "4%", w: "22%" },
  rajshahi: { left: "12%", top: "20%", w: "24%" },
  mymensingh: { left: "54%", top: "12%", w: "24%" },
  sylhet: { left: "76%", top: "12%", w: "22%" },
  dhaka: { left: "46%", top: "34%", w: "24%" },
  khulna: { left: "18%", top: "50%", w: "24%" },
  barishal: { left: "46%", top: "56%", w: "22%" },
  chattogram: { left: "64%", top: "50%", w: "28%" },
};

export function milestoneFor(greenPct: number): { stage: string; label: string } {
  if (greenPct >= 90) return { stage: "Bangladesh", label: "Fully developed green environment" };
  if (greenPct >= 75) return { stage: "Division", label: "Green streets and community forests" };
  if (greenPct >= 60) return { stage: "District", label: "Parks, flowering trees and fruit gardens" };
  if (greenPct >= 40) return { stage: "Upazila", label: "Green neighbourhoods" };
  if (greenPct >= 25) return { stage: "Village", label: "Small gardens and young trees" };
  if (greenPct >= 10) return { stage: "Neighbourhood", label: "First green patches" };
  return { stage: "Personal Land", label: "Dry and barren — plant your first seed" };
}

export const WORLD_STAGES = [
  "Personal Land",
  "Neighbourhood",
  "Village",
  "Upazila",
  "District",
  "Division",
  "Bangladesh",
];

export function colourFor(greenPct: number): string {
  if (greenPct >= 75) return "#2e7d4f";
  if (greenPct >= 60) return "#4f9b61";
  if (greenPct >= 40) return "#7cb342";
  if (greenPct >= 25) return "#a4b844";
  if (greenPct >= 10) return "#c9a227";
  return "#b07d4a";
}

export function BangladeshMap({ regions }: { regions: Region[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, RegionProgress>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const totalTrees = regions.reduce((a, r) => a + r.totalTrees, 0);
  const healthyTrees = regions.reduce((a, r) => a + r.healthyTrees, 0);
  const overallGreen = totalTrees > 0 ? Math.round((healthyTrees / totalTrees) * 100) : 0;
  const overall = milestoneFor(overallGreen);

  const select = async (region: Region) => {
    setSelectedId(region.id);
    if (progress[region.id]) return;
    setLoadingId(region.id);
    try {
      const data = await apiGet<RegionProgress>(`/api/regions/${region.id}`);
      setProgress((p) => ({ ...p, [region.id]: data }));
    } catch {
      /* keep the list-level numbers */
    } finally {
      setLoadingId(null);
    }
  };

  // Preload the first division's detail so the panel is never empty.
  useEffect(() => {
    if (regions.length > 0 && !selectedId) void select(regions[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regions.length]);

  const selected = selectedId ? regions.find((r) => r.id === selectedId) ?? null : null;
  const selectedProgress = selected ? progress[selected.id] : null;
  const selectedGreen =
    selectedProgress?.greenCoverage ??
    (selected && selected.totalTrees > 0
      ? Math.round((selected.healthyTrees / selected.totalTrees) * 100)
      : 0);
  const selectedStage = milestoneFor(selectedGreen);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <div
          className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-forest/10 bg-gradient-to-b from-sky-100 via-[#e8f0d8] to-[#dfe8c8] shadow-sm sm:aspect-[5/4]"
          role="group"
          aria-label="Schematic map of Bangladesh divisions"
        >
          <p className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-forest-deep shadow">
            Bangladesh — {overallGreen}% green · {overall.stage}
          </p>
          {regions.map((region) => {
            const pos = SCHEMATIC[region.id] ?? { left: "40%", top: "40%", w: "24%" };
            const green =
              progress[region.id]?.greenCoverage ??
              (region.totalTrees > 0 ? Math.round((region.healthyTrees / region.totalTrees) * 100) : 0);
            const active = selectedId === region.id;
            return (
              <button
                key={region.id}
                onClick={() => void select(region)}
                aria-pressed={active}
                aria-label={`${region.division} division, ${green}% green`}
                className={`absolute rounded-2xl border-2 px-2 py-2 text-left shadow-md transition-all hover:scale-[1.04] sm:px-3 ${
                  active ? "z-10 border-forest-deep ring-2 ring-forest-deep/40" : "border-white/70"
                }`}
                style={{ left: pos.left, top: pos.top, width: pos.w, background: colourFor(green) }}
              >
                <span className="flex items-center gap-1 text-xs font-bold text-white sm:text-sm">
                  <MapPin className="h-3 w-3 shrink-0" /> {region.division}
                </span>
                <span className="mt-0.5 block text-[11px] text-white/90">
                  {green}% green · {region.healthyTrees}/{region.totalTrees} healthy
                </span>
              </button>
            );
          })}
          <p className="absolute bottom-2 left-3 right-3 z-10 text-[11px] text-forest-deep/70">
            Schematic map — tile positions are approximate and for gameplay only, not real
            administrative boundaries or coordinates.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {[
            ["0–10%", "Dry and barren"],
            ["10–25%", "First green patches"],
            ["25–40%", "Small gardens, young trees"],
            ["40–60%", "Green neighbourhoods"],
            ["60–75%", "Parks, flowers, fruit gardens"],
            ["75–90%", "Green streets, community forests"],
            ["90–100%", "Fully green Bangladesh"],
          ].map(([band, label]) => (
            <span key={band} className="rounded-full bg-white px-2.5 py-1 font-semibold text-forest-deep shadow-sm">
              {band} · {label}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-forest-deep">Bangladesh overall</h2>
          <p className="mt-1 text-sm text-muted">
            {healthyTrees} healthy trees of {totalTrees} planted · {overallGreen}% green coverage
            (healthy, living trees only — dead trees stop contributing).
          </p>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-forest-fresh transition-all" style={{ width: `${overallGreen}%` }} />
          </div>
          <p className="mt-2 text-sm">
            Current stage: <strong>{overall.stage}</strong> — {overall.label}
          </p>
        </div>

        <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-forest-deep">World progression</h2>
          <ol className="mt-3 space-y-2">
            {WORLD_STAGES.map((stage, i) => {
              const reached = overallGreen >= [0, 10, 25, 40, 60, 75, 90][i];
              return (
                <li key={stage} className="flex items-center gap-2 text-sm">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      reached ? "bg-forest text-cream" : "bg-black/10 text-muted"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className={reached ? "font-semibold" : "text-muted"}>{stage}</span>
                  {reached && <span className="text-xs text-forest-fresh">reached</span>}
                </li>
              );
            })}
          </ol>
        </div>

        {selected && (
          <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-forest-deep">{selected.division} Division</h2>
            {loadingId === selected.id && !selectedProgress ? (
              <p className="mt-2 text-sm text-muted">Loading live progress…</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">
                  {selectedProgress?.healthyTrees ?? selected.healthyTrees} healthy of{" "}
                  {selectedProgress?.totalTrees ?? selected.totalTrees} trees · {selectedGreen}% green
                  coverage · green score {selected.greenScore}
                </p>
                <p className="mt-2 text-sm">
                  Stage: <strong>{selectedStage.stage}</strong> — {selectedStage.label}
                </p>
                <p className="mt-2 text-xs text-muted">
                  Districts: {selected.districts.join(", ") || "—"}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
