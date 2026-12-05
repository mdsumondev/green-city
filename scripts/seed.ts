/**
 * Green City seed script — Phase 2.
 * Seeds demo species, shop items, missions and achievements into MongoDB.
 * Usage:  MONGODB_URI="mongodb+srv://..." npm run seed
 * Creates NO users — demo users are never seeded with a known password.
 * Demo species/missions are flagged isDemo: true; items and achievements
 * are fully replaced on every run so re-seeding stays idempotent.
 * Field shapes follow src/lib/models.ts (TreeSpecies / Item / Mission /
 * Achievement). Species names and Bangla names match the demo data
 * contract in src/lib/demo.ts.
 */
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { TreeSpecies, Mission, Item, Achievement } from "../src/lib/models";

// The 17 species.
const SPECIES = [
  { name: "Mango", banglaName: "আম", category: "fruit" as const, growthDurationDays: 90, waterNeed: 60, nutritionNeed: 55, diseaseVulnerabilities: ["anthracnose", "fruit-fly"], fruitType: "Mango", flowerColor: "Pale yellow", ecologicalValue: 85, xpReward: 150 },
  { name: "Jackfruit", banglaName: "কাঁঠাল", category: "fruit" as const, growthDurationDays: 120, waterNeed: 65, nutritionNeed: 60, diseaseVulnerabilities: ["fruit-rot", "anthracnose"], fruitType: "Jackfruit", flowerColor: "Yellow-green", ecologicalValue: 90, xpReward: 180 },
  { name: "Guava", banglaName: "পেয়ারা", category: "fruit" as const, growthDurationDays: 60, waterNeed: 55, nutritionNeed: 50, diseaseVulnerabilities: ["fruit-fly", "anthracnose"], fruitType: "Guava", flowerColor: "White", ecologicalValue: 75, xpReward: 120 },
  { name: "Coconut", banglaName: "নারিকেল", category: "fruit" as const, growthDurationDays: 150, waterNeed: 70, nutritionNeed: 50, diseaseVulnerabilities: ["root-rot", "leaf-spot"], fruitType: "Coconut", flowerColor: "Cream", ecologicalValue: 80, xpReward: 200 },
  { name: "Litchi", banglaName: "লিচু", category: "fruit" as const, growthDurationDays: 100, waterNeed: 60, nutritionNeed: 55, diseaseVulnerabilities: ["fruit-borer", "anthracnose"], fruitType: "Litchi", flowerColor: "Pale yellow", ecologicalValue: 70, xpReward: 160 },
  { name: "Banana", banglaName: "কলা", category: "fruit" as const, growthDurationDays: 45, waterNeed: 70, nutritionNeed: 60, diseaseVulnerabilities: ["panama-disease", "leaf-spot"], fruitType: "Banana", flowerColor: "Purple", ecologicalValue: 65, xpReward: 100 },
  { name: "Lemon", banglaName: "লেবু", category: "fruit" as const, growthDurationDays: 50, waterNeed: 55, nutritionNeed: 45, diseaseVulnerabilities: ["citrus-canker", "aphids"], fruitType: "Lemon", flowerColor: "White", ecologicalValue: 60, xpReward: 100 },
  { name: "Krishnachura", banglaName: "কৃষ্ণচূড়া", category: "flower" as const, growthDurationDays: 80, waterNeed: 50, nutritionNeed: 45, diseaseVulnerabilities: ["leaf-spot", "aphids"], fruitType: null, flowerColor: "Orange-red", ecologicalValue: 80, xpReward: 140 },
  { name: "Radhachura", banglaName: "রাধাচূড়া", category: "flower" as const, growthDurationDays: 75, waterNeed: 50, nutritionNeed: 45, diseaseVulnerabilities: ["leaf-spot"], fruitType: null, flowerColor: "Yellow", ecologicalValue: 75, xpReward: 130 },
  { name: "Jarul", banglaName: "জারুল", category: "flower" as const, growthDurationDays: 85, waterNeed: 50, nutritionNeed: 50, diseaseVulnerabilities: ["powdery-mildew"], fruitType: null, flowerColor: "Purple", ecologicalValue: 78, xpReward: 130 },
  { name: "Bokul", banglaName: "বকুল", category: "flower" as const, growthDurationDays: 70, waterNeed: 45, nutritionNeed: 40, diseaseVulnerabilities: ["leaf-spot"], fruitType: null, flowerColor: "White", ecologicalValue: 72, xpReward: 120 },
  { name: "Sonalu", banglaName: "সোনালু", category: "flower" as const, growthDurationDays: 80, waterNeed: 50, nutritionNeed: 45, diseaseVulnerabilities: ["aphids"], fruitType: null, flowerColor: "Yellow", ecologicalValue: 76, xpReward: 130 },
  { name: "Neem", banglaName: "নিম", category: "shade" as const, growthDurationDays: 90, waterNeed: 40, nutritionNeed: 35, diseaseVulnerabilities: ["root-rot"], fruitType: null, flowerColor: "White", ecologicalValue: 95, xpReward: 120 },
  { name: "Banyan", banglaName: "বট", category: "shade" as const, growthDurationDays: 180, waterNeed: 45, nutritionNeed: 40, diseaseVulnerabilities: ["leaf-spot"], fruitType: null, flowerColor: "Pale green", ecologicalValue: 100, xpReward: 200 },
  { name: "Peepal", banglaName: "অশ্বত্থ", category: "shade" as const, growthDurationDays: 170, waterNeed: 45, nutritionNeed: 40, diseaseVulnerabilities: ["leaf-spot"], fruitType: null, flowerColor: "Pale green", ecologicalValue: 98, xpReward: 190 },
  { name: "Rain tree", banglaName: "রেইন ট্রি", category: "shade" as const, growthDurationDays: 120, waterNeed: 50, nutritionNeed: 45, diseaseVulnerabilities: ["powdery-mildew"], fruitType: null, flowerColor: "Pink", ecologicalValue: 88, xpReward: 150 },
  { name: "Arjun", banglaName: "অর্জুন", category: "shade" as const, growthDurationDays: 110, waterNeed: 50, nutritionNeed: 45, diseaseVulnerabilities: ["anthracnose"], fruitType: null, flowerColor: "White", ecologicalValue: 82, xpReward: 140 },
];

const ITEMS = [
  { key: "seed:mango", name: "Mango Seed", speciesName: "Mango", kind: "seed" as const, priceGreenPoints: 20, description: "A mango seed, ready to plant in your plot.", effect: "Plant a Mango tree in your plot." },
  { key: "seed:jackfruit", name: "Jackfruit Seed", speciesName: "Jackfruit", kind: "seed" as const, priceGreenPoints: 30, description: "A jackfruit seed, ready to plant in your plot.", effect: "Plant a Jackfruit tree in your plot." },
  { key: "seed:guava", name: "Guava Seed", speciesName: "Guava", kind: "seed" as const, priceGreenPoints: 15, description: "A guava seed, ready to plant in your plot.", effect: "Plant a Guava tree in your plot." },
  { key: "seed:neem", name: "Neem Seed", speciesName: "Neem", kind: "seed" as const, priceGreenPoints: 15, description: "A neem seed, ready to plant in your plot.", effect: "Plant a Neem tree in your plot." },
  { key: "seed:krishnachura", name: "Krishnachura Seed", speciesName: "Krishnachura", kind: "seed" as const, priceGreenPoints: 25, description: "A krishnachura seed, ready to plant in your plot.", effect: "Plant a Krishnachura tree in your plot." },
  { key: "fertilizer", name: "Fertilizer", speciesName: null, kind: "fertilizer" as const, priceGreenPoints: 10, description: "Organic fertilizer that boosts a tree's growth and health.", effect: "Restores nutrition to a tree." },
  { key: "medicine-antifungal", name: "Antifungal Medicine", speciesName: null, kind: "medicine" as const, priceGreenPoints: 25, description: "Treats fungal disease on a sick tree.", effect: "Cures fungal disease." },
  { key: "medicine-pest", name: "Pest Medicine", speciesName: null, kind: "medicine" as const, priceGreenPoints: 25, description: "Clears pests attacking a sick tree.", effect: "Clears pest infestation." },
];

const MISSIONS = [
  {
    title: "Plant Your First Tree",
    description: "Plant and register your very first tree in Green City.",
    type: "weekly" as const,
    target: 1,
    rewardXp: 100,
    rewardPoints: 0,
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-12-31"),
  },
  {
    title: "Water for 7 Days",
    description: "Water your trees for 7 days in a row and keep the streak alive.",
    type: "weekly" as const,
    target: 7,
    rewardXp: 30,
    rewardPoints: 0,
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-12-31"),
  },
  {
    title: "Heal a Sick Tree",
    description: "Treat a sick tree with the right medicine and nurse it back to health.",
    type: "weekly" as const,
    target: 1,
    rewardXp: 50,
    rewardPoints: 0,
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-12-31"),
  },
];

const ACHIEVEMENTS = [
  { key: "first-seed", name: "First Seed", description: "Plant your very first seed.", icon: "Sprout", xpReward: 20 },
  { key: "first-sprout", name: "First Sprout", description: "Watch your first seed become a sprout.", icon: "Leaf", xpReward: 30 },
  { key: "tree-guardian", name: "Tree Guardian", description: "Keep a tree healthy and alive through every season.", icon: "ShieldCheck", xpReward: 100 },
  { key: "fruit-harvest", name: "Fruit Harvest", description: "Harvest fruit from a tree you grew yourself.", icon: "Apple", xpReward: 80 },
  { key: "family-founder", name: "Family Founder", description: "Found your own Tree Family and bring players together.", icon: "Users", xpReward: 50 },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is required to seed.");
    process.exit(1);
  }
  await connectDB();
  console.log("Connected. Clearing demo species, missions, items and achievements…");
  await Promise.all([
    TreeSpecies.deleteMany({ isDemo: true }),
    Mission.deleteMany({ isDemo: true }),
    Item.deleteMany({}),
    Achievement.deleteMany({}),
  ]);

  const speciesIds = new Map<string, mongoose.Types.ObjectId>();
  for (const s of SPECIES) {
    const doc = await TreeSpecies.create({ ...s, isDemo: true });
    speciesIds.set(s.name, doc._id);
  }
  for (const item of ITEMS) {
    const { speciesName, ...rest } = item;
    await Item.create({
      ...rest,
      species: speciesName ? speciesIds.get(speciesName) : undefined,
    });
  }
  for (const m of MISSIONS) {
    await Mission.create({ ...m, isDemo: true });
  }
  for (const a of ACHIEVEMENTS) {
    await Achievement.create(a);
  }

  console.log(
    `Seeded ${SPECIES.length} species, ${ITEMS.length} shop items, ${MISSIONS.length} missions, ${ACHIEVEMENTS.length} achievements.`,
  );
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
