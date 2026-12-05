// In-memory demo store — Phase 2, Part B.
// Seeded from ./demo and used by ./data whenever no MongoDB is configured.
// The store object itself is never replaced (imports keep working); resetStore()
// restores every collection to a fresh deep copy of the seed data.
//
// NOTE: besides the collections named in the Phase 2 spec, the store also keeps
// `profiles`, `lands`, `playerMissions` and `familyActivities`. The spec's store
// shape had no home for those, but the data layer needs somewhere to persist
// them in demo mode (character profiles, PlayerLand, joined missions and family
// activity). They are additive and do not change the specified collections.

import {
  DEMO_FAMILIES,
  DEMO_MISSIONS,
  DEMO_PASSWORD_HASH,
  DEMO_SPECIES,
  DEMO_TREES,
  DEMO_USERS,
  type DemoFamily,
  type DemoMission,
  type DemoSpecies,
  type DemoTree,
  type DemoUser,
} from "./demo";

export interface InventoryLine {
  itemKey: string;
  quantity: number;
}

export interface XpTransactionEntry {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  refId?: string;
  createdAt: string;
}

export interface CareHistoryEntry {
  id: string;
  treeId: string;
  userId: string;
  action: string;
  note?: string;
  xpEarned: number;
  createdAt: string;
}

export interface NotificationEntry {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface MembershipEntry {
  familyId: string;
  userId: string;
  role: string;
}

export interface PlayerMissionEntry {
  id: string;
  userId: string;
  missionId: string;
  progress: number;
  completed: boolean;
  joinedAt: string;
}

export interface FamilyActivityEntry {
  id: string;
  familyId: string;
  userId: string;
  action: string;
  createdAt: string;
}

export interface AvatarView {
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  outfit: string;
  outfitColor: string;
}

export function emptyAvatar(): AvatarView {
  return { skinTone: "", hairStyle: "", hairColor: "", outfit: "", outfitColor: "" };
}

export interface ProfileEntry {
  userId: string;
  displayName: string;
  characterName: string;
  avatar: AvatarView;
}

export interface LandEntry {
  id: string;
  userId: string;
  division: string;
}

export interface AchievementEntry {
  id: string;
  userId: string;
  achievementId: string;
  unlockedAt: string;
}

export type StoreUser = DemoUser & { passwordHash: string };

export interface DemoStore {
  users: StoreUser[];
  trees: DemoTree[];
  species: DemoSpecies[];
  missions: DemoMission[];
  families: DemoFamily[];
  memberships: MembershipEntry[];
  inventory: Record<string, InventoryLine[]>;
  xpTransactions: XpTransactionEntry[];
  careHistory: CareHistoryEntry[];
  notifications: NotificationEntry[];
  achievements: AchievementEntry[];
  profiles: Record<string, ProfileEntry>;
  lands: LandEntry[];
  playerMissions: PlayerMissionEntry[];
  familyActivities: FamilyActivityEntry[];
}

function deepCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function freshStore(): DemoStore {
  return {
    users: DEMO_USERS.map((u) => ({
      ...deepCopy(u),
      passwordHash: DEMO_PASSWORD_HASH,
    })),
    trees: deepCopy(DEMO_TREES),
    species: deepCopy(DEMO_SPECIES),
    missions: deepCopy(DEMO_MISSIONS),
    families: deepCopy(DEMO_FAMILIES),
    memberships: [
      { familyId: "f1", userId: "u1", role: "founder" },
      { familyId: "f1", userId: "u2", role: "member" },
    ],
    inventory: {
      u1: [
        { itemKey: "seed:mango", quantity: 2 },
        { itemKey: "seed:guava", quantity: 1 },
        { itemKey: "fertilizer", quantity: 2 },
        { itemKey: "medicine-antifungal", quantity: 1 },
      ],
      u2: [
        { itemKey: "seed:neem", quantity: 1 },
        { itemKey: "seed:banana", quantity: 1 },
        { itemKey: "fertilizer", quantity: 1 },
      ],
    },
    xpTransactions: [],
    careHistory: [],
    notifications: [],
    achievements: [],
    profiles: {
      u1: {
        userId: "u1",
        displayName: "Rahima Akter",
        characterName: "Rahima",
        avatar: emptyAvatar(),
      },
      u2: {
        userId: "u2",
        displayName: "Tanvir Hasan",
        characterName: "Tanvir",
        avatar: emptyAvatar(),
      },
      admin1: {
        userId: "admin1",
        displayName: "Green City Admin",
        characterName: "Admin",
        avatar: emptyAvatar(),
      },
    },
    lands: [
      { id: "land-u1", userId: "u1", division: "Dhaka" },
      { id: "land-u2", userId: "u2", division: "Dhaka" },
      { id: "land-admin1", userId: "admin1", division: "Dhaka" },
    ],
    playerMissions: [],
    familyActivities: [],
  };
}

export const store: DemoStore = freshStore();

let idCounter = 0;

/** Unique id for a new demo-store record, e.g. nextId("tr") -> "tr_mj..._1". */
export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

/**
 * Re-create a guest user in this server instance's demo store, with starter
 * seeds, when only their id is known (e.g. from a JWT issued by another
 * serverless instance). Guests are identified by ids starting with "guest-".
 * No-op for other users, for existing guests, and in MongoDB mode (where the
 * guest is a real persisted user). Demo-mode trees are still per-instance;
 * real persistence needs MongoDB.
 */
export function ensureDemoGuest(userId: string): void {
  if (!userId.startsWith("guest-")) return;
  if (store.users.some((u) => u.id === userId)) return;
  store.users.push({
    id: userId,
    name: "Guest",
    email: `${userId}@guest.local`,
    role: "user",
    xp: 0,
    greenPoints: 100,
    passwordHash: DEMO_PASSWORD_HASH,
  });
  store.profiles[userId] = {
    userId,
    displayName: "Guest",
    characterName: "Guest",
    avatar: emptyAvatar(),
  };
  store.lands.push({ id: nextId("land"), userId, division: "Dhaka" });
  store.inventory[userId] = [
    { itemKey: "seed:mango", quantity: 3 },
    { itemKey: "seed:guava", quantity: 2 },
    { itemKey: "fertilizer", quantity: 1 },
    { itemKey: "medicine-antifungal", quantity: 1 },
  ];
}

/** Restore the store to its seed state. Used only in tests. */
export function resetStore(): void {
  Object.assign(store, freshStore());
  idCounter = 0;
}

