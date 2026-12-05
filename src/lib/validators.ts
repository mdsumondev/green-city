// Green City — Zod v4 request validators.

import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const plantSchema = z.object({
  speciesId: z.string().min(1, "speciesId is required"),
  x: z.number(),
  z: z.number(),
  regionId: z.string().min(1, "regionId is required"),
});

export const careSchema = z.object({
  action: z.enum(["water", "fertilize", "weed", "inspect", "prune", "clean"]),
});

export const treatSchema = z.object({
  medicine: z.string().min(1, "medicine is required"),
});

export const familyCreateSchema = z.object({
  name: z.string().min(3, "Family name must be at least 3 characters"),
  description: z.string().optional(),
});

export const characterSchema = z.object({
  displayName: z.string().optional(),
  characterName: z.string().optional(),
  avatar: z
    .object({
      skinTone: z.string().optional(),
      hairStyle: z.string().optional(),
      hairColor: z.string().optional(),
      outfit: z.string().optional(),
      outfitColor: z.string().optional(),
    })
    .optional(),
});

export const buySchema = z.object({
  itemKey: z.string().min(1, "itemKey is required"),
});

export const missionJoinSchema = z.object({
  missionId: z.string().min(1, "missionId is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PlantInput = z.infer<typeof plantSchema>;
export type CareInput = z.infer<typeof careSchema>;
export type TreatInput = z.infer<typeof treatSchema>;
export type FamilyCreateInput = z.infer<typeof familyCreateSchema>;
export type CharacterInput = z.infer<typeof characterSchema>;
export type BuyInput = z.infer<typeof buySchema>;
export type MissionJoinInput = z.infer<typeof missionJoinSchema>;
