// Shared client-side game types (mirrors the API {success, message, data} shape).
// These are plain JSON types — never import server modules (models/mongoose) here.

export interface ApiResult<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface GameUser {
  id: string;
  name: string;
  email: string;
  role: string;
  xp: number;
  greenPoints: number;
  profile?: {
    displayName?: string;
    characterName?: string;
    avatar?: {
      skinTone?: string;
      hairStyle?: string;
      hairColor?: string;
      outfit?: string;
      outfitColor?: string;
    };
  } | null;
}

export interface GameSpecies {
  id: string;
  name: string;
  banglaName: string;
  category: "fruit" | "flower" | "shade" | string;
  growthDurationDays: number;
  waterNeed: number;
  nutritionNeed: number;
  diseaseVulnerabilities: string[];
  fruitType: string | null;
  flowerColor: string;
  ecologicalValue: number;
  xpReward: number;
}

export interface GameTree {
  id: string;
  ownerId: string;
  speciesId: string;
  species: GameSpecies | null;
  regionId: string;
  plantingPosition: { x: number; z: number };
  growthStage: number;
  growthProgress: number;
  health: number;
  waterLevel: number;
  nutritionLevel: number;
  plantedAt: string;
  lastWateredAt?: string;
  lastCareAt?: string;
  pestStatus: number;
  totalCareActions: number;
  isAlive: boolean;
  fruitingStatus: string;
  diseaseStatus: string;
  diseaseSeverity: number;
  healthLabel?: string;
  stageName?: string;
}

export interface InventoryLine {
  itemKey: string;
  quantity: number;
  item: { itemKey: string; name: string; price: number; category: string; description: string } | null;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  type: string;
  target: number;
  rewardXp: number;
  rewardPoints: number;
}

export interface Family {
  id: string;
  name: string;
  description: string;
  founderId: string;
  memberCount: number;
}

export interface Region {
  id: string;
  division: string;
  name: string;
  districts: string[];
  greenScore: number;
  totalTrees: number;
  healthyTrees: number;
}

export interface Weather {
  regionId: string;
  date: string;
  condition: "sunny" | "cloudy" | "rainy" | string;
  waterBonusMm: number;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  xp: number;
  livingTrees: number;
  score: number;
}

export interface GameStats {
  totalTrees: number;
  verifiedTrees: number;
  activePlanters: number;
  communityForests: number;
  totalXp: number;
  co2KgPerYear: number;
}

export interface GameNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export type CareAction = "water" | "fertilize" | "inspect" | "treat" | "prune" | "harvest";

export type CharAction =
  | "idle"
  | "walking"
  | "digging"
  | "watering"
  | "planting"
  | "treating"
  | "celebrating"
  | "fetching";

/** Settlement stage from living-tree count: desert → camp → village → town → city. */
export interface SettlementStage {
  stage: "desert" | "camp" | "village" | "town" | "city";
  houses: number;
  villagers: number;
  hasStall: boolean;
}

export function settlementStage(livingTrees: number): SettlementStage {
  if (livingTrees >= 10) return { stage: "city", houses: 3, villagers: 3, hasStall: true };
  if (livingTrees >= 6) return { stage: "town", houses: 2, villagers: 2, hasStall: true };
  if (livingTrees >= 3) return { stage: "village", houses: 1, villagers: 1, hasStall: false };
  if (livingTrees >= 1) return { stage: "camp", houses: 0, villagers: 1, hasStall: false };
  return { stage: "desert", houses: 0, villagers: 0, hasStall: false };
}

/** Green % of the land: 50 living trees = a fully green settlement. */
export function greenPercent(livingTrees: number): number {
  return Math.min(100, Math.round((livingTrees / 50) * 100));
}

export interface Plot {
  x: number;
  z: number;
}

/** Fixed plantable plots on the player's land (world units). */
export const PLOTS: Plot[] = [
  { x: -6, z: -5 },
  { x: -2, z: -5 },
  { x: 2, z: -5 },
  { x: 6, z: -5 },
  { x: -6, z: -1 },
  { x: -2, z: -1 },
  { x: 2, z: -1 },
  { x: 6, z: -1 },
  { x: -6, z: 3 },
  { x: -2, z: 3 },
  { x: 2, z: 3 },
  { x: 6, z: 3 },
];

export function levelForXp(xp: number): number {
  return Math.floor(xp / 200) + 1;
}

export function xpIntoLevel(xp: number): number {
  return xp % 200;
}

export function leafColorForHealth(health: number, alive: boolean): string {
  if (!alive || health <= 0) return "#6b5a44";
  if (health >= 70) return "#4f9b61";
  if (health >= 50) return "#8fae4a";
  if (health >= 30) return "#c9a227";
  return "#8a6848";
}

export function speciesIdFromSeedKey(itemKey: string): string {
  return itemKey.replace(/^seed:/, "");
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: "no-store" });
  const json = (await res.json()) as ApiResult<T>;
  if (!json.success) throw new Error(json.message || "Request failed");
  return json.data;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<{ data: T; message: string }> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json()) as ApiResult<T>;
  if (!json.success) throw new Error(json.message || "Request failed");
  return { data: json.data, message: json.message };
}
