// Green City demo data — Phase 2, Part B.
// Used when no MongoDB is configured: the data layer (./data) falls back to
// these in-memory records via ./store. All dates are ISO strings (UTC).

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  xp: number;
  greenPoints: number;
}

export interface DemoSpecies {
  id: string;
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
}

export interface DemoTree {
  id: string;
  ownerId: string;
  speciesId: string;
  regionId: string;
  plantingPosition: { x: number; z: number };
  growthStage: number;
  growthProgress: number;
  health: number;
  waterLevel: number;
  nutritionLevel: number;
  plantedAt: string;
  lastWateredAt: string;
  lastCareAt: string;
  lastHealthCalculationAt: string;
  pestStatus: number;
  totalCareActions: number;
  isAlive: boolean;
  fruitingStatus: string;
  diseaseStatus: string;
  diseaseSeverity: number;
}

export interface DemoMission {
  id: string;
  title: string;
  description: string;
  type: "daily" | "weekly";
  target: number;
  rewardXp: number;
  rewardPoints: number;
}

export interface DemoFamily {
  id: string;
  name: string;
  description: string;
  founderId: string;
  memberCount: number;
}

export interface DemoRegion {
  id: string;
  division: string;
  districts: string[];
}

// bcryptjs hash (10 rounds) of "demo1234", generated with node at build time.
// Every demo user signs in with the password "demo1234".
export const DEMO_PASSWORD_HASH =
  "$2b$10$ibATGdMAi6rPJmlj52FfdeU5pS4P.S2Q/vuMBrJH.62sRC2TkXSRi";

export const DEMO_USERS: DemoUser[] = [
  {
    id: "u1",
    name: "Rahima Akter",
    email: "rahima@greencity.demo",
    role: "user",
    xp: 320,
    greenPoints: 150,
  },
  {
    id: "u2",
    name: "Tanvir Hasan",
    email: "tanvir@greencity.demo",
    role: "user",
    xp: 180,
    greenPoints: 90,
  },
  {
    id: "admin1",
    name: "Green City Admin",
    email: "admin@greencity.demo",
    role: "admin",
    xp: 0,
    greenPoints: 500,
  },
];

export const DEMO_SPECIES: DemoSpecies[] = [
  {
    id: "mango",
    name: "Mango",
    banglaName: "আম",
    category: "fruit",
    growthDurationDays: 90,
    waterNeed: 60,
    nutritionNeed: 55,
    diseaseVulnerabilities: ["anthracnose", "fruit-fly"],
    fruitType: "Mango",
    flowerColor: "Pale yellow",
    ecologicalValue: 85,
    xpReward: 150,
  },
  {
    id: "jackfruit",
    name: "Jackfruit",
    banglaName: "কাঁঠাল",
    category: "fruit",
    growthDurationDays: 120,
    waterNeed: 65,
    nutritionNeed: 60,
    diseaseVulnerabilities: ["fruit-rot", "anthracnose"],
    fruitType: "Jackfruit",
    flowerColor: "Yellow-green",
    ecologicalValue: 90,
    xpReward: 180,
  },
  {
    id: "guava",
    name: "Guava",
    banglaName: "পেয়ারা",
    category: "fruit",
    growthDurationDays: 60,
    waterNeed: 55,
    nutritionNeed: 50,
    diseaseVulnerabilities: ["fruit-fly", "anthracnose"],
    fruitType: "Guava",
    flowerColor: "White",
    ecologicalValue: 75,
    xpReward: 120,
  },
  {
    id: "coconut",
    name: "Coconut",
    banglaName: "নারিকেল",
    category: "fruit",
    growthDurationDays: 150,
    waterNeed: 70,
    nutritionNeed: 50,
    diseaseVulnerabilities: ["root-rot", "leaf-spot"],
    fruitType: "Coconut",
    flowerColor: "Cream",
    ecologicalValue: 80,
    xpReward: 200,
  },
  {
    id: "litchi",
    name: "Litchi",
    banglaName: "লিচু",
    category: "fruit",
    growthDurationDays: 100,
    waterNeed: 60,
    nutritionNeed: 55,
    diseaseVulnerabilities: ["fruit-borer", "anthracnose"],
    fruitType: "Litchi",
    flowerColor: "Pale yellow",
    ecologicalValue: 70,
    xpReward: 160,
  },
  {
    id: "banana",
    name: "Banana",
    banglaName: "কলা",
    category: "fruit",
    growthDurationDays: 45,
    waterNeed: 70,
    nutritionNeed: 60,
    diseaseVulnerabilities: ["panama-disease", "leaf-spot"],
    fruitType: "Banana",
    flowerColor: "Purple",
    ecologicalValue: 65,
    xpReward: 100,
  },
  {
    id: "lemon",
    name: "Lemon",
    banglaName: "লেবু",
    category: "fruit",
    growthDurationDays: 50,
    waterNeed: 55,
    nutritionNeed: 45,
    diseaseVulnerabilities: ["citrus-canker", "aphids"],
    fruitType: "Lemon",
    flowerColor: "White",
    ecologicalValue: 60,
    xpReward: 100,
  },
  {
    id: "krishnachura",
    name: "Krishnachura",
    banglaName: "কৃষ্ণচূড়া",
    category: "flower",
    growthDurationDays: 80,
    waterNeed: 50,
    nutritionNeed: 45,
    diseaseVulnerabilities: ["leaf-spot", "aphids"],
    fruitType: null,
    flowerColor: "Orange-red",
    ecologicalValue: 80,
    xpReward: 140,
  },
  {
    id: "radhachura",
    name: "Radhachura",
    banglaName: "রাধাচূড়া",
    category: "flower",
    growthDurationDays: 75,
    waterNeed: 50,
    nutritionNeed: 45,
    diseaseVulnerabilities: ["leaf-spot"],
    fruitType: null,
    flowerColor: "Yellow",
    ecologicalValue: 75,
    xpReward: 130,
  },
  {
    id: "jarul",
    name: "Jarul",
    banglaName: "জারুল",
    category: "flower",
    growthDurationDays: 85,
    waterNeed: 50,
    nutritionNeed: 50,
    diseaseVulnerabilities: ["powdery-mildew"],
    fruitType: null,
    flowerColor: "Purple",
    ecologicalValue: 78,
    xpReward: 130,
  },
  {
    id: "bokul",
    name: "Bokul",
    banglaName: "বকুল",
    category: "flower",
    growthDurationDays: 70,
    waterNeed: 45,
    nutritionNeed: 40,
    diseaseVulnerabilities: ["leaf-spot"],
    fruitType: null,
    flowerColor: "White",
    ecologicalValue: 72,
    xpReward: 120,
  },
  {
    id: "sonalu",
    name: "Sonalu",
    banglaName: "সোনালু",
    category: "flower",
    growthDurationDays: 80,
    waterNeed: 50,
    nutritionNeed: 45,
    diseaseVulnerabilities: ["aphids"],
    fruitType: null,
    flowerColor: "Yellow",
    ecologicalValue: 76,
    xpReward: 130,
  },
  {
    id: "neem",
    name: "Neem",
    banglaName: "নিম",
    category: "shade",
    growthDurationDays: 90,
    waterNeed: 40,
    nutritionNeed: 35,
    diseaseVulnerabilities: ["root-rot"],
    fruitType: null,
    flowerColor: "White",
    ecologicalValue: 95,
    xpReward: 120,
  },
  {
    id: "banyan",
    name: "Banyan",
    banglaName: "বট",
    category: "shade",
    growthDurationDays: 180,
    waterNeed: 45,
    nutritionNeed: 40,
    diseaseVulnerabilities: ["leaf-spot"],
    fruitType: null,
    flowerColor: "Pale green",
    ecologicalValue: 100,
    xpReward: 200,
  },
  {
    id: "peepal",
    name: "Peepal",
    banglaName: "অশ্বত্থ",
    category: "shade",
    growthDurationDays: 170,
    waterNeed: 45,
    nutritionNeed: 40,
    diseaseVulnerabilities: ["leaf-spot"],
    fruitType: null,
    flowerColor: "Pale green",
    ecologicalValue: 98,
    xpReward: 190,
  },
  {
    id: "raintree",
    name: "Rain tree",
    banglaName: "রেইন ট্রি",
    category: "shade",
    growthDurationDays: 120,
    waterNeed: 50,
    nutritionNeed: 45,
    diseaseVulnerabilities: ["powdery-mildew"],
    fruitType: null,
    flowerColor: "Pink",
    ecologicalValue: 88,
    xpReward: 150,
  },
  {
    id: "arjun",
    name: "Arjun",
    banglaName: "অর্জুন",
    category: "shade",
    growthDurationDays: 110,
    waterNeed: 50,
    nutritionNeed: 45,
    diseaseVulnerabilities: ["anthracnose"],
    fruitType: null,
    flowerColor: "White",
    ecologicalValue: 82,
    xpReward: 140,
  },
];

export const DEMO_TREES: DemoTree[] = [
  {
    id: "tr1",
    ownerId: "u1",
    speciesId: "mango",
    regionId: "dhaka",
    plantingPosition: { x: 2, z: 3 },
    growthStage: 5,
    growthProgress: 45,
    health: 92,
    waterLevel: 68,
    nutritionLevel: 64,
    plantedAt: "2026-11-08T00:00:00.000Z",
    lastCareAt: "2026-12-05T08:30:00.000Z",
    lastWateredAt: "2026-12-05T08:30:00.000Z",
    lastHealthCalculationAt: "2026-12-05T08:30:00.000Z",
    pestStatus: 0,
    totalCareActions: 18,
    isAlive: true,
    fruitingStatus: "ready",
    diseaseStatus: "none",
    diseaseSeverity: 0,
  },
  {
    id: "tr2",
    ownerId: "u1",
    speciesId: "jackfruit",
    regionId: "dhaka",
    plantingPosition: { x: -3, z: 5 },
    growthStage: 4,
    growthProgress: 60,
    health: 78,
    waterLevel: 55,
    nutritionLevel: 52,
    plantedAt: "2026-11-20T00:00:00.000Z",
    lastCareAt: "2026-12-04T09:15:00.000Z",
    lastWateredAt: "2026-12-04T09:15:00.000Z",
    lastHealthCalculationAt: "2026-12-04T09:15:00.000Z",
    pestStatus: 0,
    totalCareActions: 12,
    isAlive: true,
    fruitingStatus: "fruiting",
    diseaseStatus: "none",
    diseaseSeverity: 0,
  },
  {
    id: "tr3",
    ownerId: "u2",
    speciesId: "neem",
    regionId: "dhaka",
    plantingPosition: { x: 5, z: -2 },
    growthStage: 6,
    growthProgress: 20,
    health: 98,
    waterLevel: 80,
    nutritionLevel: 70,
    plantedAt: "2026-11-02T00:00:00.000Z",
    lastCareAt: "2026-12-05T07:45:00.000Z",
    lastWateredAt: "2026-12-05T07:45:00.000Z",
    lastHealthCalculationAt: "2026-12-05T07:45:00.000Z",
    pestStatus: 0,
    totalCareActions: 24,
    isAlive: true,
    fruitingStatus: "none",
    diseaseStatus: "none",
    diseaseSeverity: 0,
  },
  {
    id: "tr4",
    ownerId: "u2",
    speciesId: "krishnachura",
    regionId: "dhaka",
    plantingPosition: { x: -1, z: -4 },
    growthStage: 3,
    growthProgress: 75,
    health: 66,
    waterLevel: 48,
    nutritionLevel: 45,
    plantedAt: "2026-11-25T00:00:00.000Z",
    lastCareAt: "2026-12-03T10:00:00.000Z",
    lastWateredAt: "2026-12-03T10:00:00.000Z",
    lastHealthCalculationAt: "2026-12-03T10:00:00.000Z",
    pestStatus: 0,
    totalCareActions: 8,
    isAlive: true,
    fruitingStatus: "flowering",
    diseaseStatus: "none",
    diseaseSeverity: 0,
  },
  {
    id: "tr5",
    ownerId: "u1",
    speciesId: "guava",
    regionId: "dhaka",
    plantingPosition: { x: 0, z: -6 },
    growthStage: 2,
    growthProgress: 30,
    health: 55,
    waterLevel: 40,
    nutritionLevel: 38,
    plantedAt: "2026-12-01T00:00:00.000Z",
    lastCareAt: "2026-12-02T08:00:00.000Z",
    lastWateredAt: "2026-12-02T08:00:00.000Z",
    lastHealthCalculationAt: "2026-12-02T08:00:00.000Z",
    pestStatus: 0,
    totalCareActions: 4,
    isAlive: true,
    fruitingStatus: "none",
    // Deliberately diseased so the treat flow is exercisable in demo mode.
    diseaseStatus: "leaf-spot",
    diseaseSeverity: 2,
  },
  {
    id: "tr6",
    ownerId: "u2",
    speciesId: "banana",
    regionId: "dhaka",
    plantingPosition: { x: 4, z: 4 },
    growthStage: 4,
    growthProgress: 80,
    health: 85,
    waterLevel: 72,
    nutritionLevel: 60,
    plantedAt: "2026-11-15T00:00:00.000Z",
    lastCareAt: "2026-12-05T09:00:00.000Z",
    lastWateredAt: "2026-12-05T09:00:00.000Z",
    lastHealthCalculationAt: "2026-12-05T09:00:00.000Z",
    pestStatus: 0,
    totalCareActions: 15,
    isAlive: true,
    fruitingStatus: "ready",
    diseaseStatus: "none",
    diseaseSeverity: 0,
  },
];

export const DEMO_MISSIONS: DemoMission[] = [
  {
    id: "m1",
    title: "Plant Your First Tree",
    description: "Plant and register your very first tree.",
    type: "daily",
    target: 1,
    rewardXp: 100,
    rewardPoints: 20,
  },
  {
    id: "m2",
    title: "Water for 7 Days",
    description: "Water a tree 7 days in a row.",
    type: "weekly",
    target: 7,
    rewardXp: 150,
    rewardPoints: 30,
  },
  {
    id: "m3",
    title: "Heal a Sick Tree",
    description: "Treat a diseased tree back to health.",
    type: "weekly",
    target: 1,
    rewardXp: 120,
    rewardPoints: 25,
  },
];

export const DEMO_FAMILIES: DemoFamily[] = [
  {
    id: "f1",
    name: "Dhaka Green Family",
    description: "Neighbours growing a greener Dhaka together.",
    founderId: "u1",
    memberCount: 2,
  },
];

export const DEMO_REGIONS: DemoRegion[] = [
  {
    id: "dhaka",
    division: "Dhaka",
    districts: ["Dhaka", "Gazipur", "Narayanganj", "Tangail", "Kishoreganj"],
  },
  {
    id: "chattogram",
    division: "Chattogram",
    districts: ["Chattogram", "Cox's Bazar", "Cumilla", "Noakhali", "Rangamati"],
  },
  {
    id: "khulna",
    division: "Khulna",
    districts: ["Khulna", "Jessore", "Satkhira", "Bagerhat"],
  },
  {
    id: "rajshahi",
    division: "Rajshahi",
    districts: ["Rajshahi", "Bogura", "Pabna", "Natore"],
  },
  {
    id: "barishal",
    division: "Barishal",
    districts: ["Barishal", "Patuakhali", "Bhola", "Pirojpur"],
  },
  {
    id: "sylhet",
    division: "Sylhet",
    districts: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  },
  {
    id: "rangpur",
    division: "Rangpur",
    districts: ["Rangpur", "Dinajpur", "Kurigram", "Nilphamari"],
  },
  {
    id: "mymensingh",
    division: "Mymensingh",
    districts: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"],
  },
];
