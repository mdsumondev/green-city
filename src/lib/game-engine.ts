// Green City — pure server-authoritative game engine.
// No mongoose imports, no DB calls. All functions are deterministic and
// idempotent: re-running applyOfflineProgress for the same `now` is safe
// because progress is derived from lastHealthCalculationAt, which is
// advanced to `now` at the end of each run.

export interface GameTreeState {
  growthStage: number;
  growthProgress: number;
  health: number;
  waterLevel: number;
  nutritionLevel: number;
  diseaseStatus: string;
  diseaseSeverity: number;
  pestStatus: number;
  plantedAt: Date | string;
  lastWateredAt: Date | string;
  lastCareAt: Date | string;
  lastHealthCalculationAt: Date | string;
  isAlive: boolean;
  fruitingStatus: string;
  totalCareActions: number;
}

export const GAME_CONFIG = {
  waterDecayPerDay: 12,
  nutritionDecayPerDay: 8,
  healthDecayPerDayWhenDry: 8,
  healthDecayPerDayWhenDiseased: 6,
  diseaseRiskPerDayNeglected: 0.12,
  deathAfterDaysNeglected: 30,
  /** Growth progress gained per day for a species: 100 points spread over its full growth duration. */
  growthProgressPerDay: (growthDurationDays: number): number =>
    growthDurationDays > 0 ? 100 / growthDurationDays : 0,
  minCareIntervalHours: 4,
} as const;

export const XP_RULES = {
  plant: 20,
  germination: 30,
  seedling: 40,
  mature: 150,
  healthy7d: 100,
  treat: 50,
  harvestBase: 40,
  care: 5,
} as const;

export interface DiseaseInfo {
  id: string;
  name: string;
  symptoms: string;
  treatment: string;
  medicine: string;
  costGreenPoints: number;
  recoveryDays: number;
}

export const DISEASES: DiseaseInfo[] = [
  {
    id: "leaf-spot",
    name: "Leaf Spot",
    symptoms: "Dark spots appear on leaves, which may yellow and drop.",
    treatment: "Remove affected leaves and apply a copper-based fungicide.",
    medicine: "copper-fungicide",
    costGreenPoints: 15,
    recoveryDays: 3,
  },
  {
    id: "powdery-mildew",
    name: "Powdery Mildew",
    symptoms: "White powdery coating on leaves and young shoots.",
    treatment: "Improve airflow, prune crowded branches and apply sulfur spray.",
    medicine: "sulfur-spray",
    costGreenPoints: 12,
    recoveryDays: 3,
  },
  {
    id: "root-rot",
    name: "Root Rot",
    symptoms: "Wilting despite wet soil; roots turn dark and mushy.",
    treatment: "Stop watering, improve drainage and apply a root treatment.",
    medicine: "root-treatment",
    costGreenPoints: 25,
    recoveryDays: 5,
  },
  {
    id: "fungal",
    name: "Fungal Infection",
    symptoms: "Mouldy patches and soft, discoloured bark or leaves.",
    treatment: "Clean the affected area and apply a broad-spectrum fungicide.",
    medicine: "broad-fungicide",
    costGreenPoints: 20,
    recoveryDays: 4,
  },
  {
    id: "leaf-blight",
    name: "Leaf Blight",
    symptoms: "Leaves brown from the edges inward and dry out rapidly.",
    treatment: "Prune blighted leaves and apply a protective fungicide.",
    medicine: "blight-spray",
    costGreenPoints: 18,
    recoveryDays: 4,
  },
  {
    id: "nutrient-deficiency",
    name: "Nutrient Deficiency",
    symptoms: "Pale, yellowing leaves and slow, stunted growth.",
    treatment: "Feed with a balanced organic fertilizer.",
    medicine: "balanced-fertilizer",
    costGreenPoints: 10,
    recoveryDays: 2,
  },
  {
    id: "pest-infestation",
    name: "Pest Infestation",
    symptoms: "Tiny insects or chewed leaves; sticky residue on foliage.",
    treatment: "Spray with neem oil and remove heavily infested leaves.",
    medicine: "neem-oil",
    costGreenPoints: 12,
    recoveryDays: 3,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_OFFLINE_DAYS = 30;

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

/**
 * Deterministic pseudo-random value in [0, 1) derived from a seed.
 * Stable for a given tree and day, so offline progress never depends on
 * Math.random() and a retried calculation produces the same outcome.
 */
function deterministicRandom(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function healthLabel(
  health: number
): "Excellent" | "Healthy" | "Needs Attention" | "Unhealthy" | "Critical" | "Dead" {
  if (health <= 0) return "Dead";
  if (health >= 90) return "Excellent";
  if (health >= 70) return "Healthy";
  if (health >= 50) return "Needs Attention";
  if (health >= 30) return "Unhealthy";
  return "Critical";
}

export function stageName(stage: number): string {
  switch (Math.min(7, Math.max(1, Math.floor(stage)))) {
    case 1:
      return "Seed";
    case 2:
      return "Germination";
    case 3:
      return "Seedling";
    case 4:
      return "Young Tree";
    case 5:
      return "Growing Tree";
    case 6:
      return "Mature Tree";
    case 7:
      return "Flowering / Fruiting";
    default:
      return "Seed";
  }
}

/**
 * Advance a tree by the time elapsed since its last health calculation.
 * Mutates `tree` in place (callers persist it afterwards) and returns a
 * summary of what happened. Idempotent: calling again with the same `now`
 * advances by zero days and changes nothing.
 */
export function applyOfflineProgress(
  tree: GameTreeState,
  now: Date,
  growthDurationDays: number
): { stageAdvanced: boolean; died: boolean; xpEvents: { reason: string; amount: number }[] } {
  const xpEvents: { reason: string; amount: number }[] = [];
  let stageAdvanced = false;
  let died = false;

  if (!tree.isAlive) {
    tree.lastHealthCalculationAt = now;
    return { stageAdvanced, died, xpEvents };
  }

  const lastCalc = toDate(tree.lastHealthCalculationAt);
  const lastCare = toDate(tree.lastCareAt);
  const plantedAt = toDate(tree.plantedAt);

  const daysRaw = (now.getTime() - lastCalc.getTime()) / DAY_MS;
  const days = clamp(Math.max(0, daysRaw), 0, MAX_OFFLINE_DAYS);
  const neglectDays = Math.max(0, (now.getTime() - lastCare.getTime()) / DAY_MS);

  if (days <= 0) {
    tree.lastHealthCalculationAt = now;
    return { stageAdvanced, died, xpEvents };
  }

  // --- Resource decay -------------------------------------------------------
  tree.waterLevel = clamp(tree.waterLevel - GAME_CONFIG.waterDecayPerDay * days);
  tree.nutritionLevel = clamp(tree.nutritionLevel - GAME_CONFIG.nutritionDecayPerDay * days);

  // --- Health: decay when dry / diseased, slow recovery when well cared ----
  if (tree.waterLevel < 20) {
    tree.health = clamp(tree.health - GAME_CONFIG.healthDecayPerDayWhenDry * days);
  }
  const diseaseActive = tree.diseaseStatus !== "none";
  if (diseaseActive) {
    tree.health = clamp(tree.health - GAME_CONFIG.healthDecayPerDayWhenDiseased * days);
    tree.diseaseSeverity = clamp(tree.diseaseSeverity + 2 * days);
  }
  if (!diseaseActive && tree.waterLevel >= 50 && tree.nutritionLevel >= 50 && tree.health > 0) {
    tree.health = clamp(tree.health + 2 * days);
  }

  // --- Disease risk: neglected, thirsty trees can fall ill ------------------
  // Deterministic per tree/day so a retry cannot roll a different disease.
  if (!diseaseActive && tree.waterLevel < 25 && neglectDays > 3) {
    const seed = plantedAt.getTime() / DAY_MS + Math.floor(daysRaw);
    const roll = deterministicRandom(seed);
    if (roll < GAME_CONFIG.diseaseRiskPerDayNeglected * days) {
      const picked = DISEASES[Math.floor(deterministicRandom(seed + 1) * DISEASES.length)];
      tree.diseaseStatus = picked.id;
      tree.diseaseSeverity = clamp(20 + deterministicRandom(seed + 2) * 20);
      if (picked.id === "pest-infestation") {
        tree.pestStatus = clamp(tree.pestStatus + 30);
      }
    }
  }

  // --- Growth (only while healthy and watered enough) -----------------------
  if (tree.health >= 50 && tree.waterLevel >= 30 && tree.growthStage < 7) {
    const gain = GAME_CONFIG.growthProgressPerDay(growthDurationDays) * days;
    tree.growthProgress = clamp(tree.growthProgress + gain, 0, 100);

    while (tree.growthProgress >= 100 && tree.growthStage < 7) {
      tree.growthStage += 1;
      tree.growthProgress = clamp(tree.growthProgress - 100, 0, 100);
      stageAdvanced = true;
      if (tree.growthStage === 2) {
        xpEvents.push({ reason: "germination", amount: XP_RULES.germination });
      } else if (tree.growthStage === 3) {
        xpEvents.push({ reason: "seedling", amount: XP_RULES.seedling });
      } else if (tree.growthStage === 6) {
        xpEvents.push({ reason: "mature", amount: XP_RULES.mature });
      }
    }
  }

  // --- Fruiting progression for mature trees --------------------------------
  // Stage 6+ trees move flowering -> fruiting -> ready as progress grows.
  if (tree.growthStage >= 6 && tree.fruitingStatus !== "harvested") {
    if (tree.growthProgress >= 67) tree.fruitingStatus = "ready";
    else if (tree.growthProgress >= 34) tree.fruitingStatus = "fruiting";
    else tree.fruitingStatus = "flowering";
  }

  // --- Death after prolonged neglect ----------------------------------------
  if (tree.health <= 0 && neglectDays >= GAME_CONFIG.deathAfterDaysNeglected) {
    tree.isAlive = false;
    tree.health = 0;
    died = true;
  }

  tree.health = clamp(tree.health);
  tree.growthProgress = clamp(tree.growthProgress);
  tree.lastHealthCalculationAt = now;
  return { stageAdvanced, died, xpEvents };
}

/**
 * Apply a single care action immediately. Mutates `tree` and returns the
 * resulting water / nutrition / health levels.
 */
export function applyCare(
  tree: GameTreeState,
  action: "water" | "fertilize" | "weed" | "inspect" | "prune" | "clean",
  now: Date
): { water: number; nutrition: number; health: number } {
  switch (action) {
    case "water":
      tree.waterLevel = clamp(tree.waterLevel + 40);
      tree.lastWateredAt = now;
      break;
    case "fertilize":
      tree.nutritionLevel = clamp(tree.nutritionLevel + 35);
      break;
    case "weed":
    case "prune":
    case "clean":
      tree.health = clamp(tree.health + 5);
      break;
    case "inspect":
      // Inspecting changes nothing on its own; it just records the visit.
      break;
  }
  tree.lastCareAt = now;
  tree.totalCareActions += 1;
  return { water: tree.waterLevel, nutrition: tree.nutritionLevel, health: tree.health };
}
