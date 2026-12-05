// Green City data layer — Phase 2, Part B.
// Every function here works in two modes:
//   - MongoDB mode, when `hasDb()` reports a live database: Mongoose models.
//   - Demo mode, when there is no database: the in-memory store in ./store.
// All functions are async and throw Error with a clear message on invalid input.
// Mongoose documents are passed through `clean()` (a JSON round-trip) before
// being returned, so callers always get plain JSON-safe objects.
//
// Schema notes (aligned with ./models and ./game-engine):
//   - References use `owner`/`user`/`tree`/`family`/`mission`/`item` ObjectIds,
//     not `ownerId`/`userId`-style foreign keys. Demo-mode records keep the
//     `*Id` naming; the data layer translates at the boundary.
//   - Inventory is relational: Inventory { user, item, quantity } where Item
//     { key, kind, priceGreenPoints, species? }. Seed checks therefore resolve
//     the seed Item for a species (Item.species + kind "seed", falling back to
//     the `seed:<slug>` key) instead of matching an itemKey string.
//   - Species have no slug field; they are found by ObjectId or by name.
//   - The game engine mutates its input in place and returns a summary
//     ({ stageAdvanced, died, xpEvents } / { water, nutrition, health }), so
//     the engine result is never merged onto a tree — the mutated input is.
//     Offline-progress XP events (germination / seedling / mature) are awarded
//     inside getTreeById; the engine's lastHealthCalculationAt makes this
//     idempotent, so a second read awards nothing.
//   - PlayerProfile.avatar is a structured object, not a string.
//   - hasDb() already connects when a database is configured, so useDb() is
//     just hasDb() with a never-throw guard.
//
// Where the task text and the already-landed API routes disagree, the routes
// win on call shape: registerUser/authenticateUser take a single options
// object and return the user directly (the auth routes feed the result
// straight into signToken), plantTree takes a plant input object ({ speciesId,
// x, z, regionId } per plantSchema), listTrees accepts page/limit,
// getRegionProgress returns null for an unknown division, and getUserById
// returns null when missing. Positional overloads are still accepted for
// registerUser/authenticateUser/plantTree so both call styles work.
// careForTree/treatTree/harvestTree return { tree, xpEarned } exactly as
// specified, even though the care/treat routes name the result `tree`.

import {
  FamilyActivity,
  FamilyMembership,
  Inventory,
  Item,
  Mission,
  Notification,
  PlayerLand,
  PlayerMission,
  PlayerProfile,
  Region,
  Tree,
  TreeCareHistory,
  TreeDisease,
  TreeFamily,
  TreeSpecies,
  TreeTreatment,
  User,
  XPTransaction,
} from "./models";
import { hasDb } from "./db";
import { hashPassword, verifyPassword } from "./auth";
import {
  DISEASES,
  XP_RULES,
  applyCare,
  applyOfflineProgress,
  healthLabel,
  stageName,
  type GameTreeState,
} from "./game-engine";
import { DEMO_REGIONS, type DemoSpecies, type DemoTree } from "./demo";
import { emptyAvatar, ensureDemoGuest, nextId, store, type AvatarView } from "./store";

// ---------------------------------------------------------------------------
// Public view types
// ---------------------------------------------------------------------------

export type { AvatarView };

export type SpeciesView = DemoSpecies & { _id?: string };

export interface TreeView {
  id: string;
  ownerId: string;
  speciesId: string;
  species: SpeciesView | null;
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
  lastHealthCalculationAt?: string;
  pestStatus: number;
  totalCareActions: number;
  isAlive: boolean;
  fruitingStatus: string;
  diseaseStatus: string;
  diseaseSeverity: number;
  createdAt?: string;
  healthLabel?: string;
  stageName?: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  xp: number;
  greenPoints: number;
}

export interface ProfileView {
  userId: string;
  displayName: string;
  characterName: string;
  avatar: AvatarView;
}

export type UserWithProfile = PublicUser & { profile: ProfileView | null };

export interface InventoryView {
  itemKey: string;
  quantity: number;
  item: ShopItem | null;
}

export interface ShopItem {
  itemKey: string;
  name: string;
  price: number;
  category: string;
  description: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  xp: number;
  livingTrees: number;
  score: number;
}

export interface RegionView {
  id: string;
  division: string;
  name: string;
  districts: string[];
  greenScore: number;
  totalTrees: number;
  healthyTrees: number;
}

export interface RegionProgress {
  division: string;
  totalTrees: number;
  healthyTrees: number;
  greenCoverage: number;
}

export interface WeatherInfo {
  regionId: string;
  date: string;
  condition: "sunny" | "cloudy" | "rainy";
  waterBonusMm: number;
}

export interface NotificationView {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface MissionView {
  id: string;
  title: string;
  description: string;
  type: string;
  target: number;
  rewardXp: number;
  rewardPoints: number;
}

export interface PlayerMissionView {
  id: string;
  userId: string;
  missionId: string;
  progress: number;
  completed: boolean;
  joinedAt: string;
  mission: MissionView | null;
}

export interface FamilyView {
  id: string;
  name: string;
  description: string;
  founderId: string;
  memberCount: number;
}

export interface MembershipView {
  familyId: string;
  userId: string;
  role: string;
}

export interface FamilyActivityView {
  id: string;
  familyId: string;
  userId: string;
  action: string;
  createdAt: string;
}

export interface StatsView {
  totalTrees: number;
  verifiedTrees: number;
  activePlanters: number;
  communityForests: number;
  totalXp: number;
  co2KgPerYear: number;
}

export type CareAction = "water" | "fertilize" | "weed" | "inspect" | "prune" | "clean";

export interface TreeFilters {
  ownerId?: string;
  regionId?: string;
  speciesId?: string;
  isAlive?: boolean;
  page?: number;
  limit?: number;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PlantInput {
  speciesId: string;
  position?: { x: number; z: number };
  x?: number;
  z?: number;
  regionId?: string;
}

export interface CharacterUpdate {
  displayName?: string;
  characterName?: string;
  avatar?: Partial<AvatarView>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Estimated CO2 absorbed per living tree per year (kg). */
export const CO2_KG_PER_TREE_PER_YEAR = 21;

/** Green Points a harvest adds, on top of the species XP reward. */
export const HARVEST_GREEN_POINTS = 25;

/** Default medicine cost (Green Points) when DISEASES has no entry. */
export const DEFAULT_MEDICINE_COST = 20;

/** Default recovery window (days) when DISEASES has no entry. */
export const DEFAULT_RECOVERY_DAYS = 3;

/** Starter inventory for a newly registered user (Item keys). */
export const STARTER_SEEDS: { itemKey: string; quantity: number }[] = [
  { itemKey: "seed:mango", quantity: 3 },
  { itemKey: "seed:guava", quantity: 2 },
  { itemKey: "fertilizer", quantity: 1 },
  { itemKey: "medicine-antifungal", quantity: 1 },
];

/** Demo-mode shop. All prices are Green Points. */
export const DEMO_SHOP: ShopItem[] = [
  { itemKey: "seed:mango", name: "Mango Seed", price: 20, category: "seed", description: "A mango seed, ready to plant." },
  { itemKey: "seed:jackfruit", name: "Jackfruit Seed", price: 30, category: "seed", description: "A jackfruit seed, ready to plant." },
  { itemKey: "seed:guava", name: "Guava Seed", price: 15, category: "seed", description: "A guava seed, ready to plant." },
  { itemKey: "seed:neem", name: "Neem Seed", price: 15, category: "seed", description: "A neem seed, ready to plant." },
  { itemKey: "seed:krishnachura", name: "Krishnachura Seed", price: 25, category: "seed", description: "A krishnachura seed, ready to plant." },
  { itemKey: "fertilizer", name: "Fertilizer", price: 10, category: "fertilizer", description: "Boosts a tree's nutrition." },
  { itemKey: "medicine-antifungal", name: "Antifungal Medicine", price: 25, category: "medicine", description: "Treats fungal tree diseases." },
  { itemKey: "medicine-pest", name: "Pest Medicine", price: 25, category: "medicine", description: "Treats pest infestations." },
  { itemKey: "compost", name: "Compost", price: 15, category: "compost", description: "Rich organic compost for healthy soil." },
];

const CARE_ACTIONS: CareAction[] = ["water", "fertilize", "weed", "inspect", "prune", "clean"];

const WEATHER_CONDITIONS = ["sunny", "cloudy", "rainy", "sunny", "cloudy"] as const;

/** Tree fields the data layer writes back after running the game engine. */
const TREE_PERSIST_FIELDS = [
  "growthStage",
  "growthProgress",
  "health",
  "waterLevel",
  "nutritionLevel",
  "fruitingStatus",
  "diseaseStatus",
  "diseaseSeverity",
  "pestStatus",
  "lastWateredAt",
  "lastCareAt",
  "lastHealthCalculationAt",
  "totalCareActions",
] as const;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** JSON round-trip: turns Mongoose docs (or anything else) into plain data. */
export function clean<T>(value: unknown): T {
  if (value === undefined) return value as T;
  return JSON.parse(JSON.stringify(value)) as T;
}

function toIso(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return undefined;
}

function toPublicUser(rec: Record<string, any>): PublicUser {
  return {
    id: String(rec._id ?? rec.id ?? ""),
    name: String(rec.name ?? ""),
    email: String(rec.email ?? ""),
    role: String(rec.role ?? "user"),
    xp: Number(rec.xp ?? 0),
    greenPoints: Number(rec.greenPoints ?? 0),
  };
}

type InternalUser = PublicUser & { passwordHash: string };

function toInternalUser(rec: Record<string, any>): InternalUser {
  return { ...toPublicUser(rec), passwordHash: String(rec.passwordHash ?? "") };
}

function toAvatar(rec: unknown): AvatarView {
  const a = (rec ?? {}) as Record<string, unknown>;
  return {
    skinTone: String(a.skinTone ?? ""),
    hairStyle: String(a.hairStyle ?? ""),
    hairColor: String(a.hairColor ?? ""),
    outfit: String(a.outfit ?? ""),
    outfitColor: String(a.outfitColor ?? ""),
  };
}

function toProfileView(rec: Record<string, any>): ProfileView {
  return {
    userId: String(rec.user ?? rec.userId ?? ""),
    displayName: String(rec.displayName ?? ""),
    characterName: String(rec.characterName ?? ""),
    avatar: toAvatar(rec.avatar),
  };
}

function toMissionView(rec: Record<string, any>): MissionView {
  return {
    id: String(rec._id ?? rec.id ?? ""),
    title: String(rec.title ?? ""),
    description: String(rec.description ?? ""),
    type: String(rec.type ?? "daily"),
    target: Number(rec.target ?? 1),
    rewardXp: Number(rec.rewardXp ?? 0),
    rewardPoints: Number(rec.rewardPoints ?? 0),
  };
}

function toFamilyView(rec: Record<string, any>, memberCount: number): FamilyView {
  return {
    id: String(rec._id ?? rec.id ?? ""),
    name: String(rec.name ?? ""),
    description: String(rec.description ?? ""),
    founderId: String(rec.founder ?? rec.founderId ?? ""),
    memberCount,
  };
}

/** True when the MongoDB branch should be used; never throws. */
async function useDb(): Promise<boolean> {
  try {
    return await hasDb();
  } catch {
    return false;
  }
}

async function dbUserById(id: string): Promise<InternalUser | null> {
  try {
    const raw = await User.findById(id).lean();
    if (!raw) return null;
    return toInternalUser(clean<Record<string, any>>(raw));
  } catch {
    return null;
  }
}

async function dbUserByEmail(email: string): Promise<InternalUser | null> {
  try {
    const raw = await User.findOne({ email } as any).lean();
    if (!raw) return null;
    return toInternalUser(clean<Record<string, any>>(raw));
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Tree view + game-engine bridging
// ---------------------------------------------------------------------------

function populatedSpecies(rec: Record<string, any>): SpeciesView | null {
  const s = rec.species;
  if (s && typeof s === "object" && typeof s.name === "string") {
    const plain = clean<Record<string, any>>(s);
    return { ...plain, id: String(plain._id ?? plain.id ?? "") } as SpeciesView;
  }
  return null;
}

function toTreeView(
  raw: Record<string, any>,
  species: SpeciesView | null = null,
  speciesIdOverride?: string,
): TreeView {
  const resolvedSpecies = species ?? populatedSpecies(raw);
  const speciesId =
    speciesIdOverride ??
    String(
      resolvedSpecies?.id ??
        raw.speciesId ??
        (typeof raw.species === "string" ? raw.species : raw.species?._id) ??
        "",
    );
  return {
    id: String(raw._id ?? raw.id ?? ""),
    ownerId: String(raw.owner ?? raw.ownerId ?? raw.userId ?? ""),
    speciesId,
    species: resolvedSpecies,
    regionId: String(raw.regionId ?? ""),
    plantingPosition: {
      x: Number(raw.plantingPosition?.x ?? 0),
      z: Number(raw.plantingPosition?.z ?? 0),
    },
    growthStage: Number(raw.growthStage ?? 1),
    growthProgress: Number(raw.growthProgress ?? 0),
    health: Number(raw.health ?? 100),
    waterLevel: Number(raw.waterLevel ?? 50),
    nutritionLevel: Number(raw.nutritionLevel ?? 50),
    plantedAt: toIso(raw.plantedAt) ?? new Date().toISOString(),
    lastWateredAt: toIso(raw.lastWateredAt),
    lastCareAt: toIso(raw.lastCareAt),
    lastHealthCalculationAt: toIso(raw.lastHealthCalculationAt),
    pestStatus: Number(raw.pestStatus ?? 0),
    totalCareActions: Number(raw.totalCareActions ?? 0),
    isAlive: raw.isAlive !== false,
    fruitingStatus: String(raw.fruitingStatus ?? "none"),
    diseaseStatus: String(raw.diseaseStatus ?? "none"),
    diseaseSeverity: Number(raw.diseaseSeverity ?? 0),
    createdAt: toIso(raw.createdAt),
  };
}

function attachLabels(tree: TreeView): TreeView {
  return {
    ...tree,
    healthLabel: healthLabel(tree.health),
    stageName: stageName(tree.growthStage),
  };
}

function pickTreeFields(view: TreeView): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of TREE_PERSIST_FIELDS) {
    out[field] = (view as unknown as Record<string, unknown>)[field];
  }
  return out;
}

function syncDemoTree(entry: DemoTree, view: TreeView): void {
  const fields = pickTreeFields(view);
  for (const [key, value] of Object.entries(fields)) {
    (entry as unknown as Record<string, unknown>)[key] = value;
  }
}

async function persistTree(id: string, view: TreeView): Promise<void> {
  const changes = pickTreeFields(view);
  await Tree.updateOne({ _id: id } as any, { $set: changes } as any);
}

/** Convert a plain tree view into the shape the game engine expects. */
function toEngineInput(tree: TreeView): GameTreeState {
  const copy: Record<string, unknown> = { ...(tree as unknown as Record<string, unknown>) };
  const plantedAt = copy.plantedAt;
  if (typeof plantedAt === "string") copy.plantedAt = new Date(plantedAt);
  if (typeof copy.lastWateredAt === "string") copy.lastWateredAt = new Date(copy.lastWateredAt);
  if (typeof copy.lastCareAt === "string") copy.lastCareAt = new Date(copy.lastCareAt);
  if (typeof copy.lastHealthCalculationAt === "string") {
    copy.lastHealthCalculationAt = new Date(copy.lastHealthCalculationAt);
  }
  // The engine reads all of these; default missing ones from plantedAt so a
  // tree without engine bookkeeping still behaves sensibly.
  copy.growthProgress = Number(copy.growthProgress ?? 0);
  copy.pestStatus = Number(copy.pestStatus ?? 0);
  copy.lastWateredAt = copy.lastWateredAt ?? copy.plantedAt;
  copy.lastCareAt = copy.lastCareAt ?? copy.plantedAt;
  copy.lastHealthCalculationAt = copy.lastHealthCalculationAt ?? copy.lastCareAt;
  return copy as unknown as GameTreeState;
}

/** Merge a mutated engine input back onto a plain tree view (ISO dates). */
function fromEngineInput(tree: TreeView, input: GameTreeState): TreeView {
  const src = input as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = { ...(tree as unknown as Record<string, unknown>) };
  for (const key of Object.keys(src)) {
    const value = src[key];
    next[key] = value instanceof Date ? value.toISOString() : value;
  }
  return next as unknown as TreeView;
}

function runOfflineProgress(
  tree: TreeView,
  growthDurationDays: number,
  now: Date,
): {
  tree: TreeView;
  changed: boolean;
  xpEvents: { reason: string; amount: number }[];
} {
  const before = JSON.stringify(pickTreeFields(tree));
  const input = toEngineInput(tree);
  // Mutates `input` in place and returns a summary — never merge the summary.
  const result = applyOfflineProgress(input, now, growthDurationDays);
  const next = fromEngineInput(tree, input);
  return {
    tree: next,
    changed: JSON.stringify(pickTreeFields(next)) !== before,
    xpEvents: result.xpEvents ?? [],
  };
}

function runCare(tree: TreeView, action: CareAction, now: Date): TreeView {
  const input = toEngineInput(tree);
  // Mutates `input` in place (levels, lastCareAt, totalCareActions) and
  // returns only a level summary — merge the mutated input, not the summary.
  applyCare(input, action as any, now);
  return fromEngineInput(tree, input);
}

function diseaseInfo(disease: string): { cost: number; recoveryDays: number } {
  const found = (DISEASES as unknown as Array<Record<string, unknown>>).find(
    (d) => d.id === disease,
  );
  const cost = found ? Number(found.costGreenPoints ?? DEFAULT_MEDICINE_COST) : DEFAULT_MEDICINE_COST;
  const recoveryDays = found
    ? Number(found.recoveryDays ?? DEFAULT_RECOVERY_DAYS)
    : DEFAULT_RECOVERY_DAYS;
  return { cost, recoveryDays };
}

async function recordCare(
  treeId: string,
  userId: string,
  action: string,
  note?: string,
  xpEarned?: number,
): Promise<void> {
  if (await useDb()) {
    await new TreeCareHistory({
      tree: treeId,
      user: userId,
      action,
      note: note ?? "",
      xpEarned: xpEarned ?? 0,
    }).save();
    return;
  }
  store.careHistory.push({
    id: nextId("ch"),
    treeId,
    userId,
    action,
    note,
    xpEarned: xpEarned ?? 0,
    createdAt: new Date().toISOString(),
  });
}

async function recordFamilyActivity(
  familyId: string,
  userId: string,
  action: string,
): Promise<void> {
  if (await useDb()) {
    await new FamilyActivity({ family: familyId, user: userId, action, detail: "" }).save();
    return;
  }
  store.familyActivities.push({
    id: nextId("fa"),
    familyId,
    userId,
    action,
    createdAt: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export async function getStats(): Promise<StatsView> {
  if (await useDb()) {
    const [totalTrees, verifiedTrees, activePlanters, communityForests, livingTrees] =
      await Promise.all([
        Tree.countDocuments({} as any),
        Tree.countDocuments({ growthStage: { $gte: 6 }, isAlive: true } as any),
        User.countDocuments({ role: "user" } as any),
        TreeFamily.countDocuments({} as any),
        Tree.countDocuments({ isAlive: true } as any),
      ]);
    const xpAgg = clean<Array<{ total?: number }>>(
      await User.aggregate([{ $group: { _id: null, total: { $sum: "$xp" } } }] as any),
    );
    return {
      totalTrees,
      verifiedTrees,
      activePlanters,
      communityForests,
      totalXp: xpAgg[0]?.total ?? 0,
      co2KgPerYear: livingTrees * CO2_KG_PER_TREE_PER_YEAR,
    };
  }
  const livingTrees = store.trees.filter((t) => t.isAlive);
  return {
    totalTrees: store.trees.length,
    verifiedTrees: store.trees.filter((t) => t.growthStage >= 6 && t.isAlive).length,
    activePlanters: store.users.filter((u) => u.role === "user").length,
    communityForests: store.families.length,
    totalXp: store.users.reduce((sum, u) => sum + (u.xp ?? 0), 0),
    co2KgPerYear: livingTrees.length * CO2_KG_PER_TREE_PER_YEAR,
  };
}

// ---------------------------------------------------------------------------
// Species
// ---------------------------------------------------------------------------

export async function listSpecies(): Promise<SpeciesView[]> {
  if (await useDb()) {
    const raw = await TreeSpecies.find({} as any).lean();
    return clean<Record<string, any>[]>(raw).map(
      (s) => ({ ...s, id: String(s._id ?? s.id ?? "") }) as SpeciesView,
    );
  }
  return clean<SpeciesView[]>(store.species);
}

export async function getSpeciesById(id: string): Promise<SpeciesView | null> {
  if (!id) return null;
  if (await useDb()) {
    // Species have no slug field: match by ObjectId, then by exact name,
    // then by case-insensitive name. Never query a non-schema path: with
    // strictQuery off, an unknown path would be stripped and match any doc.
    let raw: unknown = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        raw = await TreeSpecies.findById(id).lean();
      } catch {
        raw = null;
      }
    }
    if (!raw) {
      try {
        raw = await TreeSpecies.findOne({ name: id } as any).lean();
      } catch {
        raw = null;
      }
    }
    if (!raw) {
      try {
        const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        raw = await TreeSpecies.findOne({ name: new RegExp(`^${escaped}$`, "i") } as any).lean();
      } catch {
        raw = null;
      }
    }
    if (!raw) return null;
    const rec = clean<Record<string, any>>(raw);
    return { ...rec, id: String(rec._id ?? rec.id ?? "") } as SpeciesView;
  }
  const found = store.species.find(
    (s) => s.id === id || s.name.toLowerCase() === id.toLowerCase(),
  );
  return found ? clean<SpeciesView>(found) : null;
}

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------

export async function listTrees(filters: TreeFilters = {}): Promise<TreeView[]> {
  const page = filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
  const limit = filters.limit && filters.limit > 0 ? Math.floor(filters.limit) : undefined;
  if (await useDb()) {
    const filter: Record<string, unknown> = {};
    if (filters.ownerId) filter.owner = filters.ownerId;
    if (filters.regionId) filter.regionId = filters.regionId;
    if (filters.speciesId) filter.species = filters.speciesId;
    if (filters.isAlive !== undefined) filter.isAlive = filters.isAlive;
    let query = Tree.find(filter as any).populate("species", "name banglaName growthDurationDays");
    if (limit !== undefined) query = query.skip((page - 1) * limit).limit(limit);
    const raw = await query.lean();
    return clean<Record<string, any>[]>(raw).map((rec) =>
      attachLabels(toTreeView(rec, populatedSpecies(rec))),
    );
  }
  let trees = [...store.trees];
  if (filters.ownerId) trees = trees.filter((t) => t.ownerId === filters.ownerId);
  if (filters.regionId) trees = trees.filter((t) => t.regionId === filters.regionId);
  if (filters.speciesId) trees = trees.filter((t) => t.speciesId === filters.speciesId);
  if (filters.isAlive !== undefined) trees = trees.filter((t) => t.isAlive === filters.isAlive);
  if (limit !== undefined) trees = trees.slice((page - 1) * limit, page * limit);
  return trees.map((t) => {
    const species = store.species.find((s) => s.id === t.speciesId) ?? null;
    return attachLabels(toTreeView({ ...t }, species));
  });
}

async function findTreeDoc(id: string): Promise<Record<string, any> | null> {
  try {
    const doc = await Tree.findById(id)
      .populate("species", "name banglaName growthDurationDays")
      .lean();
    if (doc) return clean<Record<string, any>>(doc);
  } catch {
    // Not an ObjectId — treated as not found below.
  }
  return null;
}

async function awardOfflineXp(
  ownerId: string,
  treeId: string,
  xpEvents: { reason: string; amount: number }[],
): Promise<void> {
  for (const event of xpEvents) {
    if (event.amount > 0) {
      await awardXp(ownerId, event.amount, event.reason, treeId);
    }
  }
}

export async function getTreeById(id: string): Promise<TreeView | null> {
  if (!id) return null;
  if (await useDb()) {
    const rec = await findTreeDoc(id);
    if (!rec) return null;
    const species =
      populatedSpecies(rec) ??
      (await getSpeciesById(
        String(
          rec.speciesId ??
            (typeof rec.species === "string" ? rec.species : rec.species?._id) ??
            "",
        ),
      ));
    const view = toTreeView(rec, species);
    const { tree: next, changed, xpEvents } = runOfflineProgress(
      view,
      species?.growthDurationDays ?? 90,
      new Date(),
    );
    if (changed) await persistTree(view.id, next);
    await awardOfflineXp(view.ownerId, view.id, xpEvents);
    return attachLabels(next);
  }
  const entry = store.trees.find((t) => t.id === id);
  if (!entry) return null;
  const species = store.species.find((s) => s.id === entry.speciesId) ?? null;
  const view = toTreeView({ ...entry }, species);
  const { tree: next, xpEvents } = runOfflineProgress(
    view,
    species?.growthDurationDays ?? 90,
    new Date(),
  );
  syncDemoTree(entry, next);
  await awardOfflineXp(entry.ownerId, entry.id, xpEvents);
  return attachLabels(next);
}

export async function plantTree(
  userId: string,
  speciesIdOrInput: string | PlantInput,
  position?: { x: number; z: number },
  regionId?: string,
): Promise<TreeView> {
  if (!userId) throw new Error("User is required");
  const input: PlantInput =
    typeof speciesIdOrInput === "string"
      ? { speciesId: speciesIdOrInput, position, regionId }
      : speciesIdOrInput;
  const speciesId = input.speciesId;
  if (!speciesId) throw new Error("Species is required");
  const pos =
    input.position ??
    (typeof input.x === "number" && typeof input.z === "number"
      ? { x: input.x, z: input.z }
      : undefined);
  if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) {
    throw new Error("Planting position must include x and z coordinates");
  }
  const region = input.regionId ?? "dhaka";

  const species = await getSpeciesById(speciesId);
  if (!species) throw new Error(`Species not found: ${speciesId}`);
  const plantXp = XP_RULES.plant ?? 20;

  if (await useDb()) {
    const user = await dbUserById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    // Resolve the seed Item for this species: prefer the Item linked to the
    // species, then the `seed:<slug>` key derived from the species name.
    const speciesDocId = String(
      (species as unknown as Record<string, unknown>)._id ?? species.id,
    );
    let seedItem: Record<string, any> | null = null;
    try {
      const bySpecies = await Item.findOne(
        { species: speciesDocId, kind: "seed" } as any,
      ).lean();
      if (bySpecies) seedItem = clean<Record<string, any>>(bySpecies);
    } catch {
      seedItem = null;
    }
    if (!seedItem) {
      const slug = species.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      for (const key of [`seed:${slug}`, `seed:${species.id}`]) {
        try {
          const found = await Item.findOne({ key } as any).lean();
          if (found) {
            seedItem = clean<Record<string, any>>(found);
            break;
          }
        } catch {
          // Ignore and try the next key.
        }
      }
    }
    if (!seedItem) {
      throw new Error("No seed for this species — buy one from the shop");
    }
    const itemId = String(seedItem._id ?? seedItem.id ?? "");
    const inv = await Inventory.findOne({ user: userId, item: itemId } as any).lean();
    const quantity = inv ? clean<Record<string, any>>(inv).quantity ?? 0 : 0;
    if (quantity <= 0) {
      throw new Error("No seed for this species — buy one from the shop");
    }
    await Inventory.updateOne(
      { user: userId, item: itemId } as any,
      { $inc: { quantity: -1 } } as any,
    );
    const now = new Date();
    const created = await new Tree({
      owner: userId,
      species: speciesDocId,
      regionId: region,
      plantingPosition: { x: pos.x, z: pos.z },
      growthStage: 1,
      growthProgress: 0,
      health: 100,
      waterLevel: 60,
      nutritionLevel: 60,
      diseaseStatus: "none",
      diseaseSeverity: 0,
      pestStatus: 0,
      plantedAt: now,
      lastWateredAt: now,
      lastCareAt: now,
      lastHealthCalculationAt: now,
      isAlive: true,
      fruitingStatus: "none",
      totalCareActions: 0,
    }).save();
    const rec = clean<Record<string, any>>(created);
    const treeId = String(rec._id ?? rec.id ?? "");
    await awardXp(userId, plantXp, "plant", treeId);
    await recordCare(treeId, userId, "plant", undefined, plantXp);
    return attachLabels(toTreeView(rec, species, species.id));
  }

  ensureDemoGuest(userId);
  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error(`User not found: ${userId}`);
  const seedKey = `seed:${species.id}`;
  const inv = store.inventory[userId] ?? [];
  const line = inv.find((l) => l.itemKey === seedKey);
  if (!line || line.quantity <= 0) {
    throw new Error("No seed for this species — buy one from the shop");
  }
  line.quantity -= 1;
  const nowIso = new Date().toISOString();
  const entry: DemoTree = {
    id: nextId("tr"),
    ownerId: userId,
    speciesId: species.id,
    regionId: region,
    plantingPosition: { x: pos.x, z: pos.z },
    growthStage: 1,
    growthProgress: 0,
    health: 100,
    waterLevel: 60,
    nutritionLevel: 60,
    plantedAt: nowIso,
    lastWateredAt: nowIso,
    lastCareAt: nowIso,
    lastHealthCalculationAt: nowIso,
    pestStatus: 0,
    totalCareActions: 0,
    isAlive: true,
    fruitingStatus: "none",
    diseaseStatus: "none",
    diseaseSeverity: 0,
  };
  store.trees.push(entry);
  await awardXp(userId, plantXp, "plant", entry.id);
  await recordCare(entry.id, userId, "plant", undefined, plantXp);
  return attachLabels(toTreeView({ ...entry }, species));
}

export async function careForTree(
  userId: string,
  treeId: string,
  action: CareAction,
): Promise<{ tree: TreeView; xpEarned: number }> {
  if (!CARE_ACTIONS.includes(action)) throw new Error(`Unknown care action: ${action}`);
  // Runs offline progress first and throws when the tree is missing.
  const tree = await getTreeById(treeId);
  if (!tree) throw new Error(`Tree not found: ${treeId}`);
  if (tree.ownerId !== userId) throw new Error("Not your tree");
  // applyCare updates lastCareAt and totalCareActions itself.
  const afterCare = runCare(tree, action, new Date());
  const xpEarned = action === "inspect" ? 0 : (XP_RULES.care ?? 5);
  if (await useDb()) {
    await persistTree(tree.id, afterCare);
  } else {
    const entry = store.trees.find((t) => t.id === treeId);
    if (entry) syncDemoTree(entry, afterCare);
  }
  await recordCare(treeId, userId, action, undefined, xpEarned);
  if (xpEarned > 0) await awardXp(userId, xpEarned, "care", treeId);
  return { tree: attachLabels(afterCare), xpEarned };
}

export async function treatTree(
  userId: string,
  treeId: string,
  medicine: string,
): Promise<{ tree: TreeView; xpEarned: number }> {
  if (!medicine || typeof medicine !== "string") throw new Error("Medicine is required");
  const tree = await getTreeById(treeId);
  if (!tree) throw new Error(`Tree not found: ${treeId}`);
  if (tree.ownerId !== userId) throw new Error("Not your tree");
  if (!tree.diseaseStatus || tree.diseaseStatus === "none") {
    throw new Error("This tree is not diseased");
  }
  const { cost, recoveryDays } = diseaseInfo(tree.diseaseStatus);
  const xpEarned = XP_RULES.treat ?? 50;
  const now = new Date();
  const cured: TreeView = {
    ...tree,
    diseaseStatus: "none",
    diseaseSeverity: 0,
    lastCareAt: now.toISOString(),
  };

  if (await useDb()) {
    const user = await dbUserById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    if ((user.greenPoints ?? 0) < cost) {
      throw new Error(`Not enough Green Points — treatment costs ${cost} Green Points`);
    }
    // Record the treatment first so a later failure cannot leave the tree
    // cured and the user charged with no audit trail.
    await new TreeTreatment({
      tree: treeId,
      user: userId,
      medicine,
      costGreenPoints: cost,
      appliedAt: now,
      recoveryEndsAt: new Date(now.getTime() + recoveryDays * 24 * 60 * 60 * 1000),
      status: "active",
    }).save();
    await new TreeDisease({
      tree: treeId,
      disease: tree.diseaseStatus,
      severity: tree.diseaseSeverity,
      status: "resolved",
      diagnosedAt: now,
      resolvedAt: now,
    }).save();
    await User.updateOne({ _id: userId } as any, { $inc: { greenPoints: -cost } } as any);
    await persistTree(tree.id, cured);
    await recordCare(treeId, userId, "treat", medicine, xpEarned);
    await awardXp(userId, xpEarned, "treat", treeId);
    return { tree: attachLabels(cured), xpEarned };
  }

  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error(`User not found: ${userId}`);
  if (user.greenPoints < cost) {
    throw new Error(`Not enough Green Points — treatment costs ${cost} Green Points`);
  }
  user.greenPoints -= cost;
  const entry = store.trees.find((t) => t.id === treeId);
  if (!entry) throw new Error(`Tree not found: ${treeId}`);
  entry.diseaseStatus = "none";
  entry.diseaseSeverity = 0;
  entry.lastCareAt = now.toISOString();
  await recordCare(treeId, userId, "treat", medicine, xpEarned);
  await awardXp(userId, xpEarned, "treat", treeId);
  const species = store.species.find((s) => s.id === entry.speciesId) ?? null;
  return { tree: attachLabels(toTreeView({ ...entry }, species)), xpEarned };
}

export async function harvestTree(
  userId: string,
  treeId: string,
): Promise<{ tree: TreeView; xpEarned: number }> {
  const tree = await getTreeById(treeId);
  if (!tree) throw new Error(`Tree not found: ${treeId}`);
  if (tree.ownerId !== userId) throw new Error("Not your tree");
  if (tree.fruitingStatus !== "ready") {
    throw new Error("This tree is not ready for harvest");
  }
  const species = await getSpeciesById(tree.speciesId);
  const xpEarned = species?.xpReward ?? 50;
  const harvested: TreeView = { ...tree, fruitingStatus: "harvested" };
  if (await useDb()) {
    await persistTree(tree.id, harvested);
    await User.updateOne(
      { _id: userId } as any,
      { $inc: { greenPoints: HARVEST_GREEN_POINTS } } as any,
    );
  } else {
    const entry = store.trees.find((t) => t.id === treeId);
    if (entry) entry.fruitingStatus = "harvested";
    const user = store.users.find((u) => u.id === userId);
    if (user) user.greenPoints += HARVEST_GREEN_POINTS;
  }
  await recordCare(treeId, userId, "harvest", undefined, xpEarned);
  await awardXp(userId, xpEarned, "harvest", treeId);
  return { tree: attachLabels(harvested), xpEarned };
}

// ---------------------------------------------------------------------------
// Users / auth
// ---------------------------------------------------------------------------

export async function registerUser(
  nameOrInput: string | RegisterInput,
  email?: string,
  password?: string,
): Promise<UserWithProfile> {
  const input: RegisterInput =
    typeof nameOrInput === "string"
      ? { name: nameOrInput, email: email ?? "", password: password ?? "" }
      : nameOrInput;
  const name = input.name?.trim() ?? "";
  const emailAddress = input.email?.trim() ?? "";
  const plainPassword = input.password ?? "";
  if (!name) throw new Error("Name is required");
  if (!emailAddress || !emailAddress.includes("@")) {
    throw new Error("A valid email is required");
  }
  if (plainPassword.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }

  if (await useDb()) {
    const existing = await dbUserByEmail(emailAddress);
    if (existing) throw new Error("Email already registered");
    const passwordHash = await hashPassword(plainPassword);
    const created = await new User({
      name,
      email: emailAddress,
      passwordHash,
      role: "user",
      xp: 0,
      greenPoints: 100,
    }).save();
    const rec = clean<Record<string, any>>(created);
    const userId = String(rec._id ?? rec.id ?? "");
    const profileRec = await new PlayerProfile({
      user: userId,
      displayName: name,
      characterName: name,
      avatar: emptyAvatar(),
    }).save();
    await new PlayerLand({ user: userId, division: "Dhaka" }).save();
    // Starter seeds, for whatever shop Items have been seeded so far.
    const starterItems = clean<Record<string, any>[]>(
      await Item.find({ key: { $in: STARTER_SEEDS.map((s) => s.itemKey) } } as any).lean(),
    );
    for (const seed of STARTER_SEEDS) {
      const item = starterItems.find((i) => String(i.key ?? "") === seed.itemKey);
      if (!item) continue;
      await new Inventory({
        user: userId,
        item: String(item._id ?? item.id ?? ""),
        quantity: seed.quantity,
      }).save();
    }
    return {
      ...toPublicUser(rec),
      profile: toProfileView(clean<Record<string, any>>(profileRec)),
    };
  }

  if (store.users.some((u) => u.email === emailAddress)) {
    throw new Error("Email already registered");
  }
  const passwordHash = await hashPassword(plainPassword);
  const id = nextId("u");
  const user = {
    id,
    name,
    email: emailAddress,
    role: "user" as const,
    xp: 0,
    greenPoints: 100,
    passwordHash,
  };
  store.users.push(user);
  const profile = {
    userId: id,
    displayName: name,
    characterName: name,
    avatar: emptyAvatar(),
  };
  store.profiles[id] = profile;
  store.lands.push({ id: nextId("land"), userId: id, division: "Dhaka" });
  store.inventory[id] = STARTER_SEEDS.map((s) => ({ ...s }));
  return { ...toPublicUser(user), profile };
}

/**
 * Create a guest player — no email, no password, no login screen. The guest
 * gets a random id, starter seeds and 100 Green Points, exactly like a new
 * registered user. The id is carried in the session JWT, so a returning
 * guest is the same player; in demo mode ensureDemoGuest() rebuilds the
 * record on any server instance from the id alone.
 */
export async function createGuestUser(): Promise<UserWithProfile> {
  const id = `guest-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  const email = `${id}@guest.local`;
  const password = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + "7x";
  const passwordHash = await hashPassword(password);

  if (await useDb()) {
    const created = await new User({
      name: "Guest",
      email,
      passwordHash,
      role: "user",
      xp: 0,
      greenPoints: 100,
    }).save();
    const rec = clean<Record<string, any>>(created);
    const userId = String(rec._id ?? rec.id ?? "");
    const profileRec = await new PlayerProfile({
      user: userId,
      displayName: "Guest",
      characterName: "Guest",
      avatar: emptyAvatar(),
    }).save();
    await new PlayerLand({ user: userId, division: "Dhaka" }).save();
    const starterItems = clean<Record<string, any>[]>(
      await Item.find({ key: { $in: STARTER_SEEDS.map((s) => s.itemKey) } } as any).lean(),
    );
    for (const seed of STARTER_SEEDS) {
      const item = starterItems.find((i) => String(i.key ?? "") === seed.itemKey);
      if (!item) continue;
      await new Inventory({
        user: userId,
        item: String(item._id ?? item.id ?? ""),
        quantity: seed.quantity,
      }).save();
    }
    return {
      ...toPublicUser(rec),
      profile: toProfileView(clean<Record<string, any>>(profileRec)),
    };
  }

  const user = {
    id,
    name: "Guest",
    email,
    role: "user" as const,
    xp: 0,
    greenPoints: 100,
    passwordHash,
  };
  store.users.push(user);
  const profile = {
    userId: id,
    displayName: "Guest",
    characterName: "Guest",
    avatar: emptyAvatar(),
  };
  store.profiles[id] = profile;
  store.lands.push({ id: nextId("land"), userId: id, division: "Dhaka" });
  store.inventory[id] = STARTER_SEEDS.map((s) => ({ ...s }));
  return { ...toPublicUser(user), profile };
}

export async function authenticateUser(
  emailOrInput: string | LoginInput,
  password?: string,
): Promise<UserWithProfile> {
  const input: LoginInput =
    typeof emailOrInput === "string"
      ? { email: emailOrInput, password: password ?? "" }
      : emailOrInput;
  const emailAddress = input.email?.trim() ?? "";
  const plainPassword = input.password ?? "";
  if (!emailAddress || !plainPassword) {
    throw new Error("Invalid email or password");
  }
  const found = (await useDb())
    ? await dbUserByEmail(emailAddress)
    : (store.users.find((u) => u.email === emailAddress) ?? null);
  if (!found || !found.passwordHash) throw new Error("Invalid email or password");
  const valid = await verifyPassword(plainPassword, found.passwordHash);
  if (!valid) throw new Error("Invalid email or password");
  const user = await getUserById(found.id);
  if (!user) throw new Error("Invalid email or password");
  return user;
}

export async function getUserById(id: string): Promise<UserWithProfile | null> {
  if (!id) return null;
  if (await useDb()) {
    const user = await dbUserById(id);
    if (!user) return null;
    let profile: ProfileView | null = null;
    try {
      const raw = await PlayerProfile.findOne({ user: id } as any).lean();
      if (raw) profile = toProfileView(clean<Record<string, any>>(raw));
    } catch {
      profile = null;
    }
    return { ...toPublicUser(user), profile };
  }
  ensureDemoGuest(id);
  const user = store.users.find((u) => u.id === id);
  if (!user) return null;
  const profile =
    store.profiles[id] ??
    ({
      userId: id,
      displayName: user.name,
      characterName: user.name,
      avatar: emptyAvatar(),
    } as ProfileView);
  return { ...toPublicUser(user), profile };
}

export async function updateCharacter(
  userId: string,
  character: CharacterUpdate,
): Promise<UserWithProfile> {
  if (!userId) throw new Error("User is required");
  const hasChange =
    character.displayName !== undefined ||
    character.characterName !== undefined ||
    character.avatar !== undefined;
  if (!hasChange) throw new Error("Nothing to update");
  if (await useDb()) {
    const user = await dbUserById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    let existingAvatar: AvatarView = emptyAvatar();
    try {
      const raw = await PlayerProfile.findOne({ user: userId } as any).lean();
      if (raw) existingAvatar = toAvatar(clean<Record<string, any>>(raw).avatar);
    } catch {
      // No existing profile — upsert creates one below.
    }
    const changes: Record<string, unknown> = {};
    if (character.displayName !== undefined) changes.displayName = character.displayName;
    if (character.characterName !== undefined) changes.characterName = character.characterName;
    if (character.avatar !== undefined) {
      changes.avatar = { ...existingAvatar, ...character.avatar };
    }
    await PlayerProfile.findOneAndUpdate(
      { user: userId } as any,
      { $set: changes } as any,
      { upsert: true, new: true } as any,
    );
  } else {
    const user = store.users.find((u) => u.id === userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    const existing = store.profiles[userId];
    store.profiles[userId] = {
      userId,
      displayName: existing?.displayName ?? user.name,
      characterName: existing?.characterName ?? user.name,
      ...character,
      avatar: { ...(existing?.avatar ?? emptyAvatar()), ...(character.avatar ?? {}) },
    };
  }
  const updated = await getUserById(userId);
  if (!updated) throw new Error(`User not found: ${userId}`);
  return updated;
}

// ---------------------------------------------------------------------------
// Inventory / shop
// ---------------------------------------------------------------------------

export async function getInventory(userId: string): Promise<InventoryView[]> {
  if (!userId) throw new Error("User is required");
  if (await useDb()) {
    const rows = clean<Record<string, any>[]>(
      await Inventory.find({ user: userId } as any)
        .populate("item", "key name kind priceGreenPoints description")
        .lean(),
    );
    return rows.map((row) => {
      const item =
        row.item && typeof row.item === "object"
          ? clean<Record<string, any>>(row.item)
          : null;
      const itemKey = item ? String(item.key ?? "") : "";
      return {
        itemKey,
        quantity: Number(row.quantity ?? 0),
        item: item
          ? {
              itemKey,
              name: String(item.name ?? itemKey),
              price: Number(item.priceGreenPoints ?? 0),
              category: String(item.kind ?? ""),
              description: String(item.description ?? ""),
            }
          : null,
      };
    });
  }
  ensureDemoGuest(userId);
  return clean<InventoryView[]>(
    (store.inventory[userId] ?? []).map((line) => ({
      ...line,
      item: DEMO_SHOP.find((s) => s.itemKey === line.itemKey) ?? null,
    })),
  );
}

export async function listItems(): Promise<ShopItem[]> {
  if (await useDb()) {
    const raw = await Item.find({} as any).lean();
    return clean<Record<string, any>[]>(raw).map((i) => ({
      itemKey: String(i.key ?? i.itemKey ?? ""),
      name: String(i.name ?? i.key ?? i.itemKey ?? ""),
      price: Number(i.priceGreenPoints ?? i.price ?? i.cost ?? 0),
      category: String(i.kind ?? i.category ?? ""),
      description: String(i.description ?? ""),
    }));
  }
  return clean<ShopItem[]>(DEMO_SHOP);
}

export async function buyItem(
  userId: string,
  itemKey: string,
): Promise<{ inventory: InventoryView[]; greenPoints: number }> {
  if (!userId) throw new Error("User is required");
  if (!itemKey) throw new Error("Item is required");
  if (await useDb()) {
    const raw = await Item.findOne({ key: itemKey } as any).lean();
    if (!raw) throw new Error(`Unknown item: ${itemKey}`);
    const item = clean<Record<string, any>>(raw);
    const price = Number(item.priceGreenPoints ?? 0);
    const user = await dbUserById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    if ((user.greenPoints ?? 0) < price) {
      throw new Error(
        `Not enough Green Points — ${String(item.name ?? itemKey)} costs ${price} Green Points`,
      );
    }
    await User.updateOne({ _id: userId } as any, { $inc: { greenPoints: -price } } as any);
    const itemId = String(item._id ?? item.id ?? "");
    await Inventory.findOneAndUpdate(
      { user: userId, item: itemId } as any,
      { $inc: { quantity: 1 } } as any,
      { upsert: true, new: true } as any,
    );
    const inventory = await getInventory(userId);
    const fresh = await dbUserById(userId);
    return { inventory, greenPoints: fresh?.greenPoints ?? 0 };
  }
  const shopItem = DEMO_SHOP.find((i) => i.itemKey === itemKey);
  if (!shopItem) throw new Error(`Unknown item: ${itemKey}`);
  ensureDemoGuest(userId);
  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error(`User not found: ${userId}`);
  if (user.greenPoints < shopItem.price) {
    throw new Error(
      `Not enough Green Points — ${shopItem.name} costs ${shopItem.price} Green Points`,
    );
  }
  user.greenPoints -= shopItem.price;
  const inv = store.inventory[userId] ?? (store.inventory[userId] = []);
  const line = inv.find((l) => l.itemKey === itemKey);
  if (line) line.quantity += 1;
  else inv.push({ itemKey, quantity: 1 });
  return { inventory: await getInventory(userId), greenPoints: user.greenPoints };
}

// ---------------------------------------------------------------------------
// XP
// ---------------------------------------------------------------------------

export async function awardXp(
  userId: string,
  amount: number,
  reason: string,
  refId?: string,
): Promise<number> {
  if (!userId) throw new Error("User is required");
  if (!reason) throw new Error("Reason is required");
  if (await useDb()) {
    if (amount > 0) {
      await new XPTransaction({ user: userId, amount, reason, refId }).save();
      await User.updateOne({ _id: userId } as any, { $inc: { xp: amount } } as any);
    }
    const user = await dbUserById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    return user.xp ?? 0;
  }
  ensureDemoGuest(userId);
  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error(`User not found: ${userId}`);
  if (amount > 0) {
    user.xp += amount;
    store.xpTransactions.push({
      id: nextId("tx"),
      userId,
      amount,
      reason,
      refId,
      createdAt: new Date().toISOString(),
    });
  }
  return user.xp;
}

// ---------------------------------------------------------------------------
// Missions
// ---------------------------------------------------------------------------

export async function listMissions(): Promise<MissionView[]> {
  if (await useDb()) {
    const raw = await Mission.find({} as any).lean();
    return clean<Record<string, any>[]>(raw).map((m) => toMissionView(m));
  }
  return clean<MissionView[]>(store.missions);
}

async function dbMissionById(missionId: string): Promise<Record<string, any> | null> {
  try {
    const raw = await Mission.findById(missionId).lean();
    if (raw) return clean<Record<string, any>>(raw);
  } catch {
    // Not an ObjectId — treated as not found below.
  }
  return null;
}

export async function joinMission(
  userId: string,
  missionId: string,
): Promise<PlayerMissionView> {
  if (!userId) throw new Error("User is required");
  if (!missionId) throw new Error("Mission is required");
  if (await useDb()) {
    const missionRec = await dbMissionById(missionId);
    if (!missionRec) throw new Error(`Mission not found: ${missionId}`);
    const mission = toMissionView(missionRec);
    const missionDocId = String(missionRec._id ?? missionRec.id ?? missionId);
    const existing = await PlayerMission.findOne(
      { user: userId, mission: missionDocId } as any,
    ).lean();
    if (existing) {
      const rec = clean<Record<string, any>>(existing);
      return {
        id: String(rec._id ?? rec.id ?? ""),
        userId: String(rec.user ?? rec.userId ?? userId),
        missionId: missionDocId,
        progress: Number(rec.progress ?? 0),
        completed: rec.completed === true,
        joinedAt: toIso(rec.createdAt ?? rec.joinedAt) ?? new Date().toISOString(),
        mission,
      };
    }
    const created = await new PlayerMission({
      user: userId,
      mission: missionDocId,
      progress: 0,
      completed: false,
      completedAt: null,
    }).save();
    const rec = clean<Record<string, any>>(created);
    return {
      id: String(rec._id ?? rec.id ?? ""),
      userId,
      missionId: missionDocId,
      progress: 0,
      completed: false,
      joinedAt: toIso(rec.createdAt) ?? new Date().toISOString(),
      mission,
    };
  }
  const mission = store.missions.find((m) => m.id === missionId);
  if (!mission) throw new Error(`Mission not found: ${missionId}`);
  const existing = store.playerMissions.find(
    (p) => p.userId === userId && p.missionId === missionId,
  );
  if (existing) {
    return { ...clean<PlayerMissionView>(existing), mission: clean<MissionView>(mission) };
  }
  const entry = {
    id: nextId("pm"),
    userId,
    missionId,
    progress: 0,
    completed: false,
    joinedAt: new Date().toISOString(),
  };
  store.playerMissions.push(entry);
  return { ...clean<PlayerMissionView>(entry), mission: clean<MissionView>(mission) };
}

export async function listPlayerMissions(userId: string): Promise<PlayerMissionView[]> {
  if (!userId) throw new Error("User is required");
  if (await useDb()) {
    const rows = clean<Record<string, any>[]>(
      await PlayerMission.find({ user: userId } as any).lean(),
    );
    const missions = await listMissions();
    const byId = new Map(missions.map((m) => [m.id, m]));
    return rows.map((rec) => {
      const missionId = String(rec.mission ?? rec.missionId ?? "");
      return {
        id: String(rec._id ?? rec.id ?? ""),
        userId: String(rec.user ?? rec.userId ?? userId),
        missionId,
        progress: Number(rec.progress ?? 0),
        completed: rec.completed === true,
        joinedAt: toIso(rec.createdAt ?? rec.joinedAt) ?? new Date().toISOString(),
        mission: byId.get(missionId) ?? null,
      };
    });
  }
  return store.playerMissions
    .filter((p) => p.userId === userId)
    .map((p) => {
      const mission = store.missions.find((m) => m.id === p.missionId) ?? null;
      return {
        ...clean<PlayerMissionView>(p),
        mission: mission ? clean<MissionView>(mission) : null,
      };
    });
}

// ---------------------------------------------------------------------------
// Families
// ---------------------------------------------------------------------------

export async function listFamilies(): Promise<FamilyView[]> {
  if (await useDb()) {
    const raw = clean<Record<string, any>[]>(await TreeFamily.find({} as any).lean());
    const out: FamilyView[] = [];
    for (const rec of raw) {
      const id = String(rec._id ?? rec.id ?? "");
      const memberCount =
        typeof rec.memberCount === "number"
          ? rec.memberCount
          : await FamilyMembership.countDocuments({ family: id } as any);
      out.push(toFamilyView(rec, memberCount));
    }
    return out;
  }
  return store.families.map((f) => ({
    ...clean<FamilyView>(f),
    memberCount: store.memberships.filter((m) => m.familyId === f.id).length,
  }));
}

async function findFamilyRec(familyId: string): Promise<Record<string, any> | null> {
  try {
    const raw = await TreeFamily.findById(familyId).lean();
    if (raw) return clean<Record<string, any>>(raw);
  } catch {
    // Not an ObjectId — treated as not found below.
  }
  return null;
}

export async function createFamily(
  userId: string,
  name: string,
  description: string,
): Promise<FamilyView> {
  const cleanName = name?.trim() ?? "";
  if (!userId) throw new Error("User is required");
  if (!cleanName) throw new Error("Family name is required");
  if (await useDb()) {
    const user = await dbUserById(userId);
    if (!user) throw new Error(`User not found: ${userId}`);
    const existing = await TreeFamily.findOne({ name: cleanName } as any).lean();
    if (existing) throw new Error("Family name already taken");
    const created = await new TreeFamily({
      name: cleanName,
      description: description ?? "",
      founder: userId,
      memberCount: 1,
    }).save();
    const rec = clean<Record<string, any>>(created);
    const familyId = String(rec._id ?? rec.id ?? "");
    await new FamilyMembership({ family: familyId, user: userId, role: "founder" }).save();
    await recordFamilyActivity(familyId, userId, "family-created");
    return toFamilyView(rec, 1);
  }
  if (store.families.some((f) => f.name === cleanName)) {
    throw new Error("Family name already taken");
  }
  const family = {
    id: nextId("f"),
    name: cleanName,
    description: description ?? "",
    founderId: userId,
    memberCount: 1,
  };
  store.families.push(family);
  store.memberships.push({ familyId: family.id, userId, role: "founder" });
  await recordFamilyActivity(family.id, userId, "family-created");
  return clean<FamilyView>(family);
}

export async function joinFamily(
  userId: string,
  familyId: string,
): Promise<MembershipView> {
  if (!userId) throw new Error("User is required");
  if (!familyId) throw new Error("Family is required");
  if (await useDb()) {
    const family = await findFamilyRec(familyId);
    if (!family) throw new Error(`Family not found: ${familyId}`);
    const id = String(family._id ?? family.id ?? familyId);
    const existing = await FamilyMembership.findOne({ family: id, user: userId } as any).lean();
    if (existing) {
      const rec = clean<Record<string, any>>(existing);
      return {
        familyId: String(rec.family ?? rec.familyId ?? id),
        userId: String(rec.user ?? rec.userId ?? userId),
        role: String(rec.role ?? "member"),
      };
    }
    await new FamilyMembership({ family: id, user: userId, role: "member" }).save();
    await TreeFamily.updateOne({ _id: id } as any, { $inc: { memberCount: 1 } } as any);
    await recordFamilyActivity(id, userId, "joined");
    return { familyId: id, userId, role: "member" };
  }
  const family = store.families.find((f) => f.id === familyId);
  if (!family) throw new Error(`Family not found: ${familyId}`);
  const existing = store.memberships.find(
    (m) => m.familyId === familyId && m.userId === userId,
  );
  if (existing) return clean<MembershipView>(existing);
  const membership = { familyId, userId, role: "member" };
  store.memberships.push(membership);
  await recordFamilyActivity(familyId, userId, "joined");
  return clean<MembershipView>(membership);
}

export async function leaveFamily(
  userId: string,
  familyId: string,
): Promise<{ ok: boolean; familyId: string }> {
  if (!userId) throw new Error("User is required");
  if (!familyId) throw new Error("Family is required");
  if (await useDb()) {
    const family = await findFamilyRec(familyId);
    if (!family) throw new Error(`Family not found: ${familyId}`);
    const id = String(family._id ?? family.id ?? familyId);
    const existing = await FamilyMembership.findOne({ family: id, user: userId } as any).lean();
    if (!existing) throw new Error("You are not a member of this family");
    await FamilyMembership.deleteOne({ family: id, user: userId } as any);
    await TreeFamily.updateOne({ _id: id } as any, { $inc: { memberCount: -1 } } as any);
    await recordFamilyActivity(id, userId, "left");
    return { ok: true, familyId: id };
  }
  const index = store.memberships.findIndex(
    (m) => m.familyId === familyId && m.userId === userId,
  );
  if (index === -1) throw new Error("You are not a member of this family");
  store.memberships.splice(index, 1);
  await recordFamilyActivity(familyId, userId, "left");
  return { ok: true, familyId };
}

export async function listFamilyActivity(familyId: string): Promise<FamilyActivityView[]> {
  if (!familyId) throw new Error("Family is required");
  if (await useDb()) {
    const raw = await FamilyActivity.find({ family: familyId } as any)
      .sort({ createdAt: -1 })
      .lean();
    return clean<Record<string, any>[]>(raw).map((rec) => ({
      id: String(rec._id ?? rec.id ?? ""),
      familyId: String(rec.family ?? rec.familyId ?? familyId),
      userId: String(rec.user ?? rec.userId ?? ""),
      action: String(rec.action ?? rec.type ?? ""),
      createdAt: toIso(rec.createdAt) ?? new Date().toISOString(),
    }));
  }
  return store.familyActivities
    .filter((a) => a.familyId === familyId)
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((a) => clean<FamilyActivityView>(a));
}

// ---------------------------------------------------------------------------
// Leaderboard
// ---------------------------------------------------------------------------

export async function getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 20;
  if (await useDb()) {
    const agg = clean<Array<{ _id?: unknown; livingTrees?: number }>>(
      await Tree.aggregate([
        { $match: { isAlive: true, health: { $gte: 70 } } },
        { $group: { _id: "$owner", livingTrees: { $sum: 1 } } },
      ] as any),
    );
    const counts = new Map(agg.map((a) => [String(a._id ?? ""), a.livingTrees ?? 0]));
    const users = clean<Record<string, any>[]>(await User.find({} as any).lean());
    return users
      .map((rec) => {
        const user = toPublicUser(rec);
        const livingTrees = counts.get(user.id) ?? 0;
        return {
          userId: user.id,
          name: user.name,
          xp: user.xp,
          livingTrees,
          score: livingTrees * 100 + user.xp,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, safeLimit);
  }
  return store.users
    .map((user) => {
      const livingTrees = store.trees.filter(
        (t) => t.ownerId === user.id && t.isAlive && t.health >= 70,
      ).length;
      return {
        userId: user.id,
        name: user.name,
        xp: user.xp,
        livingTrees,
        score: livingTrees * 100 + user.xp,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, safeLimit);
}

// ---------------------------------------------------------------------------
// Regions
// ---------------------------------------------------------------------------

function regionGreenScore(totalTrees: number): number {
  return Math.min(40, Math.max(5, 8 + totalTrees * 5));
}

export async function listRegions(): Promise<RegionView[]> {
  if (await useDb()) {
    // Region docs are per division/district/upazila (level field). Group
    // them by division; tree counts are computed live from Tree.regionId.
    const all = clean<Record<string, any>[]>(await Region.find({} as any).lean());
    const byDivision = new Map<
      string,
      { doc: Record<string, any> | null; districts: string[] }
    >();
    for (const rec of all) {
      const division = String(rec.division ?? "");
      if (!division) continue;
      if (rec.level === "division") {
        const entry = byDivision.get(division) ?? { doc: null, districts: [] };
        entry.doc = rec;
        byDivision.set(division, entry);
      } else if (rec.level === "district") {
        const entry = byDivision.get(division) ?? { doc: null, districts: [] };
        entry.districts.push(String(rec.district ?? ""));
        byDivision.set(division, entry);
      }
    }
    const out: RegionView[] = [];
    for (const entry of Array.from(byDivision.entries())) {
      const division = entry[0];
      const doc = entry[1].doc;
      const districts = entry[1].districts;
      const slug = division.toLowerCase();
      const regionIds = [slug, division];
      const totalTrees = await Tree.countDocuments({ regionId: { $in: regionIds } } as any);
      const healthyTrees = await Tree.countDocuments({
        regionId: { $in: regionIds },
        isAlive: true,
        health: { $gte: 70 },
      } as any);
      out.push({
        id: slug,
        division,
        name: division,
        districts: districts.filter((d, i) => districts.indexOf(d) === i).sort(),
        greenScore: Number(doc?.greenScore ?? regionGreenScore(totalTrees)),
        totalTrees,
        healthyTrees,
      });
    }
    return out;
  }
  return DEMO_REGIONS.map((region) => {
    const trees = store.trees.filter((t) => t.regionId === region.id);
    const healthyTrees = trees.filter((t) => t.isAlive && t.health >= 70).length;
    return {
      id: region.id,
      division: region.division,
      name: region.division,
      districts: [...region.districts],
      greenScore: regionGreenScore(trees.length),
      totalTrees: trees.length,
      healthyTrees,
    };
  });
}

export async function getRegionProgress(division: string): Promise<RegionProgress | null> {
  if (!division || typeof division !== "string") throw new Error("Division is required");
  const slug = division.trim().toLowerCase();
  if (await useDb()) {
    const raw = clean<Record<string, any>[]>(await Region.find({} as any).lean());
    const match = raw.find((r) => String(r.division ?? "").toLowerCase() === slug);
    if (!match) return null;
    const name = String(match.division ?? division);
    const regionIds = [slug, name];
    const totalTrees = await Tree.countDocuments({ regionId: { $in: regionIds } } as any);
    const healthyTrees = await Tree.countDocuments({
      regionId: { $in: regionIds },
      isAlive: true,
      health: { $gte: 70 },
    } as any);
    return {
      division: name,
      totalTrees,
      healthyTrees,
      greenCoverage: totalTrees > 0 ? Math.round((healthyTrees / totalTrees) * 100) : 0,
    };
  }
  const match = DEMO_REGIONS.find((r) => r.id === slug || r.division.toLowerCase() === slug);
  if (!match) return null;
  const trees = store.trees.filter((t) => t.regionId === match.id);
  const healthyTrees = trees.filter((t) => t.isAlive && t.health >= 70).length;
  return {
    division: match.division,
    totalTrees: trees.length,
    healthyTrees,
    greenCoverage: trees.length > 0 ? Math.round((healthyTrees / trees.length) * 100) : 0,
  };
}

// ---------------------------------------------------------------------------
// Weather (deterministic, no external API)
// ---------------------------------------------------------------------------

export async function getWeather(regionId: string, dateStr?: string): Promise<WeatherInfo> {
  if (!regionId || typeof regionId !== "string") throw new Error("Region is required");
  const date = dateStr ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Date must be YYYY-MM-DD");
  }
  let hash = 0;
  const key = `${regionId}${date}`;
  for (let i = 0; i < key.length; i++) hash += key.charCodeAt(i);
  const condition = WEATHER_CONDITIONS[hash % WEATHER_CONDITIONS.length];
  const waterBonusMm = condition === "rainy" ? 8 : condition === "cloudy" ? 2 : 0;
  return { regionId, date, condition, waterBonusMm };
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function getNotifications(userId: string): Promise<NotificationView[]> {
  if (!userId) throw new Error("User is required");
  if (await useDb()) {
    const raw = await Notification.find({ user: userId } as any)
      .sort({ createdAt: -1 })
      .lean();
    return clean<Record<string, any>[]>(raw).map((rec) => ({
      id: String(rec._id ?? rec.id ?? ""),
      userId: String(rec.user ?? rec.userId ?? userId),
      type: String(rec.type ?? "info"),
      title: String(rec.title ?? ""),
      body: String(rec.body ?? ""),
      read: rec.read === true,
      createdAt: toIso(rec.createdAt) ?? new Date().toISOString(),
    }));
  }
  return store.notifications
    .filter((n) => n.userId === userId)
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((n) => clean<NotificationView>(n));
}

export async function addNotification(
  userId: string,
  type: string,
  title: string,
  body: string,
): Promise<NotificationView> {
  if (!userId) throw new Error("User is required");
  if (!type) throw new Error("Notification type is required");
  if (!title?.trim()) throw new Error("Notification title is required");
  if (!body?.trim()) throw new Error("Notification body is required");
  if (await useDb()) {
    const created = await new Notification({
      user: userId,
      type,
      title: title.trim(),
      body: body.trim(),
      read: false,
    }).save();
    const rec = clean<Record<string, any>>(created);
    return {
      id: String(rec._id ?? rec.id ?? ""),
      userId,
      type,
      title: title.trim(),
      body: body.trim(),
      read: false,
      createdAt: toIso(rec.createdAt) ?? new Date().toISOString(),
    };
  }
  const entry = {
    id: nextId("ntf"),
    userId,
    type,
    title: title.trim(),
    body: body.trim(),
    read: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.push(entry);
  return clean<NotificationView>(entry);
}

export async function markNotificationRead(
  userId: string,
  id: string,
): Promise<NotificationView> {
  if (!userId) throw new Error("User is required");
  if (!id) throw new Error("Notification is required");
  if (await useDb()) {
    const updated = await Notification.findOneAndUpdate(
      { _id: id, user: userId } as any,
      { $set: { read: true } } as any,
      { new: true } as any,
    ).lean();
    if (!updated) throw new Error(`Notification not found: ${id}`);
    const rec = clean<Record<string, any>>(updated);
    return {
      id: String(rec._id ?? rec.id ?? ""),
      userId: String(rec.user ?? rec.userId ?? userId),
      type: String(rec.type ?? "info"),
      title: String(rec.title ?? ""),
      body: String(rec.body ?? ""),
      read: rec.read === true,
      createdAt: toIso(rec.createdAt) ?? new Date().toISOString(),
    };
  }
  const entry = store.notifications.find((n) => n.id === id && n.userId === userId);
  if (!entry) throw new Error(`Notification not found: ${id}`);
  entry.read = true;
  return clean<NotificationView>(entry);
}
