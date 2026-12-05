// Green City — Mongoose models (data layer only, no business logic).
// Uses the `models.X || model("X", schema)` cache pattern so hot reloads
// and serverless re-invocations never re-register a model.

import mongoose, { Schema, model, models, type Types } from "mongoose";

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: "user" | "moderator" | "admin";
  greenPoints: number;
  xp: number;
  streak: number;
  suspended: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "moderator", "admin"], default: "user" },
    greenPoints: { type: Number, default: 100 },
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    suspended: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
UserSchema.index({ email: 1 });

export const User = models.User || model<IUser>("User", UserSchema);

// ---------------------------------------------------------------------------
// PlayerProfile
// ---------------------------------------------------------------------------

export interface IPlayerProfile {
  user: Types.ObjectId;
  displayName: string;
  characterName: string;
  avatar: {
    skinTone: string;
    hairStyle: string;
    hairColor: string;
    outfit: string;
    outfitColor: string;
  };
  level: number;
  totalTreesPlanted: number;
  totalTreesAlive: number;
  createdAt: Date;
  updatedAt: Date;
}

const AvatarSchema = new Schema(
  {
    skinTone: { type: String, default: "" },
    hairStyle: { type: String, default: "" },
    hairColor: { type: String, default: "" },
    outfit: { type: String, default: "" },
    outfitColor: { type: String, default: "" },
  },
  { _id: false }
);

const PlayerProfileSchema = new Schema<IPlayerProfile>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    displayName: { type: String, default: "" },
    characterName: { type: String, default: "" },
    avatar: { type: AvatarSchema, default: () => ({}) },
    level: { type: Number, default: 1 },
    totalTreesPlanted: { type: Number, default: 0 },
    totalTreesAlive: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PlayerProfile =
  models.PlayerProfile || model<IPlayerProfile>("PlayerProfile", PlayerProfileSchema);

// ---------------------------------------------------------------------------
// PlayerLand
// ---------------------------------------------------------------------------

export interface IPlayerLand {
  user: Types.ObjectId;
  division: string;
  district: string;
  upazila: string;
  unionWard: string;
  soilQuality: number;
  decorations: string[];
  createdAt: Date;
  updatedAt: Date;
}

const PlayerLandSchema = new Schema<IPlayerLand>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    division: { type: String, default: "" },
    district: { type: String, default: "" },
    upazila: { type: String, default: "" },
    unionWard: { type: String, default: "" },
    soilQuality: { type: Number, default: 50, min: 0, max: 100 },
    decorations: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const PlayerLand =
  models.PlayerLand || model<IPlayerLand>("PlayerLand", PlayerLandSchema);

// ---------------------------------------------------------------------------
// TreeSpecies
// ---------------------------------------------------------------------------

export interface ITreeSpecies {
  name: string;
  banglaName: string;
  category: "fruit" | "flower" | "shade";
  growthDurationDays: number;
  waterNeed: number;
  nutritionNeed: number;
  diseaseVulnerabilities: string[];
  fruitType: string | null;
  flowerColor: string;
  ecologicalValue: number;
  xpReward: number;
  isDemo: boolean;
}

const TreeSpeciesSchema = new Schema<ITreeSpecies>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    banglaName: { type: String, default: "" },
    category: { type: String, enum: ["fruit", "flower", "shade"], required: true },
    growthDurationDays: { type: Number, required: true, min: 1 },
    waterNeed: { type: Number, default: 50, min: 0, max: 100 },
    nutritionNeed: { type: Number, default: 50, min: 0, max: 100 },
    diseaseVulnerabilities: { type: [String], default: [] },
    fruitType: { type: String, default: null },
    flowerColor: { type: String, default: "" },
    ecologicalValue: { type: Number, default: 0 },
    xpReward: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const TreeSpecies =
  models.TreeSpecies || model<ITreeSpecies>("TreeSpecies", TreeSpeciesSchema);

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

export type DiseaseStatus =
  | "none"
  | "leaf-spot"
  | "powdery-mildew"
  | "root-rot"
  | "fungal"
  | "leaf-blight"
  | "nutrient-deficiency"
  | "pest-infestation";

export type FruitingStatus = "none" | "flowering" | "fruiting" | "ready" | "harvested";

export interface ITree {
  owner: Types.ObjectId;
  species: Types.ObjectId;
  regionId: string;
  plantingPosition: { x: number; z: number };
  growthStage: number;
  growthProgress: number;
  health: number;
  waterLevel: number;
  nutritionLevel: number;
  diseaseStatus: DiseaseStatus;
  diseaseSeverity: number;
  pestStatus: number;
  plantedAt: Date;
  lastWateredAt: Date;
  lastCareAt: Date;
  lastHealthCalculationAt: Date;
  isAlive: boolean;
  fruitingStatus: FruitingStatus;
  totalCareActions: number;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TreeSchema = new Schema<ITree>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    species: { type: Schema.Types.ObjectId, ref: "TreeSpecies", required: true },
    regionId: { type: String, required: true, index: true },
    plantingPosition: {
      x: { type: Number, required: true },
      z: { type: Number, required: true },
    },
    growthStage: { type: Number, default: 1, min: 1, max: 7 },
    growthProgress: { type: Number, default: 0, min: 0, max: 100 },
    health: { type: Number, default: 100, min: 0, max: 100 },
    waterLevel: { type: Number, default: 60, min: 0, max: 100 },
    nutritionLevel: { type: Number, default: 60, min: 0, max: 100 },
    diseaseStatus: {
      type: String,
      enum: [
        "none",
        "leaf-spot",
        "powdery-mildew",
        "root-rot",
        "fungal",
        "leaf-blight",
        "nutrient-deficiency",
        "pest-infestation",
      ],
      default: "none",
    },
    diseaseSeverity: { type: Number, default: 0, min: 0, max: 100 },
    pestStatus: { type: Number, default: 0, min: 0, max: 100 },
    plantedAt: { type: Date, default: () => new Date() },
    lastWateredAt: { type: Date, default: () => new Date() },
    lastCareAt: { type: Date, default: () => new Date() },
    lastHealthCalculationAt: { type: Date, default: () => new Date() },
    isAlive: { type: Boolean, default: true },
    fruitingStatus: {
      type: String,
      enum: ["none", "flowering", "fruiting", "ready", "harvested"],
      default: "none",
    },
    totalCareActions: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
TreeSchema.index({ owner: 1, isAlive: 1 });
TreeSchema.index({ regionId: 1 });

export const Tree = models.Tree || model<ITree>("Tree", TreeSchema);

// ---------------------------------------------------------------------------
// TreeCareHistory
// ---------------------------------------------------------------------------

export type CareAction =
  | "plant"
  | "water"
  | "fertilize"
  | "weed"
  | "inspect"
  | "treat"
  | "prune"
  | "clean"
  | "harvest";

export interface ITreeCareHistory {
  tree: Types.ObjectId;
  user: Types.ObjectId;
  action: CareAction;
  note: string;
  xpEarned: number;
  createdAt: Date;
  updatedAt: Date;
}

const TreeCareHistorySchema = new Schema<ITreeCareHistory>(
  {
    tree: { type: Schema.Types.ObjectId, ref: "Tree", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: {
      type: String,
      enum: ["plant", "water", "fertilize", "weed", "inspect", "treat", "prune", "clean", "harvest"],
      required: true,
    },
    note: { type: String, default: "" },
    xpEarned: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const TreeCareHistory =
  models.TreeCareHistory || model<ITreeCareHistory>("TreeCareHistory", TreeCareHistorySchema);

// ---------------------------------------------------------------------------
// TreeDisease
// ---------------------------------------------------------------------------

export interface ITreeDisease {
  tree: Types.ObjectId;
  disease: string;
  severity: number;
  status: "active" | "recovering" | "resolved";
  diagnosedAt: Date;
  resolvedAt: Date | null;
}

const TreeDiseaseSchema = new Schema<ITreeDisease>(
  {
    tree: { type: Schema.Types.ObjectId, ref: "Tree", required: true },
    disease: { type: String, required: true },
    severity: { type: Number, default: 0, min: 0, max: 100 },
    status: { type: String, enum: ["active", "recovering", "resolved"], default: "active" },
    diagnosedAt: { type: Date, default: () => new Date() },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const TreeDisease =
  models.TreeDisease || model<ITreeDisease>("TreeDisease", TreeDiseaseSchema);

// ---------------------------------------------------------------------------
// TreeTreatment
// ---------------------------------------------------------------------------

export interface ITreeTreatment {
  tree: Types.ObjectId;
  user: Types.ObjectId;
  medicine: string;
  costGreenPoints: number;
  appliedAt: Date;
  recoveryEndsAt: Date;
  status: "active" | "done";
}

const TreeTreatmentSchema = new Schema<ITreeTreatment>(
  {
    tree: { type: Schema.Types.ObjectId, ref: "Tree", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    medicine: { type: String, required: true },
    costGreenPoints: { type: Number, default: 0 },
    appliedAt: { type: Date, default: () => new Date() },
    recoveryEndsAt: { type: Date, required: true },
    status: { type: String, enum: ["active", "done"], default: "active" },
  },
  { timestamps: true }
);

export const TreeTreatment =
  models.TreeTreatment || model<ITreeTreatment>("TreeTreatment", TreeTreatmentSchema);

// ---------------------------------------------------------------------------
// Item
// ---------------------------------------------------------------------------

export interface IItem {
  key: string;
  name: string;
  kind: "seed" | "medicine" | "fertilizer" | "tool" | "decoration" | "outfit";
  priceGreenPoints: number;
  species?: Types.ObjectId;
  description: string;
  effect: string;
}

const ItemSchema = new Schema<IItem>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    kind: {
      type: String,
      enum: ["seed", "medicine", "fertilizer", "tool", "decoration", "outfit"],
      required: true,
    },
    priceGreenPoints: { type: Number, required: true, min: 0 },
    species: { type: Schema.Types.ObjectId, ref: "TreeSpecies" },
    description: { type: String, default: "" },
    effect: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Item = models.Item || model<IItem>("Item", ItemSchema);

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export interface IInventory {
  user: Types.ObjectId;
  item: Types.ObjectId;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

const InventorySchema = new Schema<IInventory>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    item: { type: Schema.Types.ObjectId, ref: "Item", required: true },
    quantity: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);
InventorySchema.index({ user: 1, item: 1 }, { unique: true });

export const Inventory =
  models.Inventory || model<IInventory>("Inventory", InventorySchema);

// ---------------------------------------------------------------------------
// XPTransaction
// ---------------------------------------------------------------------------

export type XpReason =
  | "plant"
  | "germination"
  | "seedling"
  | "mature"
  | "healthy-7d"
  | "treat"
  | "harvest"
  | "mission"
  | "family"
  | "care";

export interface IXPTransaction {
  user: Types.ObjectId;
  amount: number;
  reason: XpReason;
  refId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const XPTransactionSchema = new Schema<IXPTransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true },
    reason: {
      type: String,
      enum: [
        "plant",
        "germination",
        "seedling",
        "mature",
        "healthy-7d",
        "treat",
        "harvest",
        "mission",
        "family",
        "care",
      ],
      required: true,
    },
    refId: { type: String },
  },
  { timestamps: true }
);

export const XPTransaction =
  models.XPTransaction || model<IXPTransaction>("XPTransaction", XPTransactionSchema);

// ---------------------------------------------------------------------------
// Achievement / PlayerAchievement
// ---------------------------------------------------------------------------

export interface IAchievement {
  key: string;
  name: string;
  description: string;
  xpReward: number;
  icon: string;
}

const AchievementSchema = new Schema<IAchievement>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    xpReward: { type: Number, default: 0 },
    icon: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Achievement =
  models.Achievement || model<IAchievement>("Achievement", AchievementSchema);

export interface IPlayerAchievement {
  user: Types.ObjectId;
  achievement: Types.ObjectId;
  unlockedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PlayerAchievementSchema = new Schema<IPlayerAchievement>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    achievement: { type: Schema.Types.ObjectId, ref: "Achievement", required: true },
    unlockedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);
PlayerAchievementSchema.index({ user: 1, achievement: 1 }, { unique: true });

export const PlayerAchievement =
  models.PlayerAchievement ||
  model<IPlayerAchievement>("PlayerAchievement", PlayerAchievementSchema);

// ---------------------------------------------------------------------------
// Mission / PlayerMission
// ---------------------------------------------------------------------------

export interface IMission {
  title: string;
  description: string;
  type: "daily" | "weekly" | "seasonal";
  target: number;
  rewardXp: number;
  rewardPoints: number;
  startDate: Date;
  endDate: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MissionSchema = new Schema<IMission>(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    type: { type: String, enum: ["daily", "weekly", "seasonal"], required: true },
    target: { type: Number, required: true, min: 1 },
    rewardXp: { type: Number, default: 0 },
    rewardPoints: { type: Number, default: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Mission = models.Mission || model<IMission>("Mission", MissionSchema);

export interface IPlayerMission {
  user: Types.ObjectId;
  mission: Types.ObjectId;
  progress: number;
  completed: boolean;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PlayerMissionSchema = new Schema<IPlayerMission>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    mission: { type: Schema.Types.ObjectId, ref: "Mission", required: true },
    progress: { type: Number, default: 0, min: 0 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
PlayerMissionSchema.index({ user: 1, mission: 1 }, { unique: true });

export const PlayerMission =
  models.PlayerMission || model<IPlayerMission>("PlayerMission", PlayerMissionSchema);

// ---------------------------------------------------------------------------
// TreeFamily / FamilyMembership / FamilyActivity
// ---------------------------------------------------------------------------

export interface ITreeFamily {
  name: string;
  description: string;
  founder: Types.ObjectId;
  memberCount: number;
  totalTrees: number;
  createdAt: Date;
  updatedAt: Date;
}

const TreeFamilySchema = new Schema<ITreeFamily>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    founder: { type: Schema.Types.ObjectId, ref: "User", required: true },
    memberCount: { type: Number, default: 1, min: 0 },
    totalTrees: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const TreeFamily =
  models.TreeFamily || model<ITreeFamily>("TreeFamily", TreeFamilySchema);

export interface IFamilyMembership {
  family: Types.ObjectId;
  user: Types.ObjectId;
  role: "founder" | "member";
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const FamilyMembershipSchema = new Schema<IFamilyMembership>(
  {
    family: { type: Schema.Types.ObjectId, ref: "TreeFamily", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["founder", "member"], default: "member" },
    joinedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);
FamilyMembershipSchema.index({ family: 1, user: 1 }, { unique: true });

export const FamilyMembership =
  models.FamilyMembership || model<IFamilyMembership>("FamilyMembership", FamilyMembershipSchema);

export interface IFamilyActivity {
  family: Types.ObjectId;
  user: Types.ObjectId;
  action: string;
  detail: string;
  createdAt: Date;
  updatedAt: Date;
}

const FamilyActivitySchema = new Schema<IFamilyActivity>(
  {
    family: { type: Schema.Types.ObjectId, ref: "TreeFamily", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true },
    detail: { type: String, default: "" },
  },
  { timestamps: true }
);

export const FamilyActivity =
  models.FamilyActivity || model<IFamilyActivity>("FamilyActivity", FamilyActivitySchema);

// ---------------------------------------------------------------------------
// FriendConnection
// ---------------------------------------------------------------------------

export interface IFriendConnection {
  requester: Types.ObjectId;
  addressee: Types.ObjectId;
  status: "pending" | "accepted" | "blocked";
  createdAt: Date;
  updatedAt: Date;
}

const FriendConnectionSchema = new Schema<IFriendConnection>(
  {
    requester: { type: Schema.Types.ObjectId, ref: "User", required: true },
    addressee: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted", "blocked"], default: "pending" },
  },
  { timestamps: true }
);
FriendConnectionSchema.index({ requester: 1, addressee: 1 }, { unique: true });

export const FriendConnection =
  models.FriendConnection ||
  model<IFriendConnection>("FriendConnection", FriendConnectionSchema);

// ---------------------------------------------------------------------------
// Region / RegionalProgress
// ---------------------------------------------------------------------------

export interface IRegion {
  division: string;
  district: string;
  upazila: string;
  level: "division" | "district" | "upazila";
  greenScore: number;
  totalTrees: number;
  healthyTrees: number;
  totalPlayers: number;
  createdAt: Date;
  updatedAt: Date;
}

const RegionSchema = new Schema<IRegion>(
  {
    division: { type: String, required: true },
    district: { type: String, required: true },
    upazila: { type: String, default: "" },
    level: { type: String, enum: ["division", "district", "upazila"], required: true },
    greenScore: { type: Number, default: 0 },
    totalTrees: { type: Number, default: 0, min: 0 },
    healthyTrees: { type: Number, default: 0, min: 0 },
    totalPlayers: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);
RegionSchema.index({ division: 1, district: 1, upazila: 1 }, { unique: true });

export const Region = models.Region || model<IRegion>("Region", RegionSchema);

export interface IRegionalProgress {
  region: Types.ObjectId;
  date: string;
  totalTrees: number;
  healthyTrees: number;
  greenCoverage: number;
  createdAt: Date;
  updatedAt: Date;
}

const RegionalProgressSchema = new Schema<IRegionalProgress>(
  {
    region: { type: Schema.Types.ObjectId, ref: "Region", required: true },
    date: { type: String, required: true },
    totalTrees: { type: Number, default: 0, min: 0 },
    healthyTrees: { type: Number, default: 0, min: 0 },
    greenCoverage: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);
RegionalProgressSchema.index({ region: 1, date: 1 }, { unique: true });

export const RegionalProgress =
  models.RegionalProgress ||
  model<IRegionalProgress>("RegionalProgress", RegionalProgressSchema);

// ---------------------------------------------------------------------------
// WeatherState
// ---------------------------------------------------------------------------

export interface IWeatherState {
  regionId: string;
  date: string;
  condition: "sunny" | "cloudy" | "rainy" | "stormy" | "foggy";
  temperatureC: number;
  rainfallMm: number;
  createdAt: Date;
  updatedAt: Date;
}

const WeatherStateSchema = new Schema<IWeatherState>(
  {
    regionId: { type: String, required: true },
    date: { type: String, required: true },
    condition: {
      type: String,
      enum: ["sunny", "cloudy", "rainy", "stormy", "foggy"],
      required: true,
    },
    temperatureC: { type: Number, required: true },
    rainfallMm: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);
WeatherStateSchema.index({ regionId: 1, date: 1 }, { unique: true });

export const WeatherState =
  models.WeatherState || model<IWeatherState>("WeatherState", WeatherStateSchema);

// ---------------------------------------------------------------------------
// Notification
// ---------------------------------------------------------------------------

export interface INotification {
  user: Types.ObjectId;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Notification =
  models.Notification || model<INotification>("Notification", NotificationSchema);

// ---------------------------------------------------------------------------
// GameSettings
// ---------------------------------------------------------------------------

export interface IGameSettings {
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
  createdAt: Date;
  updatedAt: Date;
}

const GameSettingsSchema = new Schema<IGameSettings>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const GameSettings =
  models.GameSettings || model<IGameSettings>("GameSettings", GameSettingsSchema);

// ---------------------------------------------------------------------------
// Type helper: document types for consumers.
// ---------------------------------------------------------------------------

export type UserDoc = mongoose.HydratedDocument<IUser>;
export type TreeDoc = mongoose.HydratedDocument<ITree>;
export type TreeSpeciesDoc = mongoose.HydratedDocument<ITreeSpecies>;

export default mongoose;
