"use client";

import { useEffect, useState } from "react";
import { Sprout, Droplets, Heart, Star, Users, ArrowRight } from "lucide-react";

const STEPS = [
  {
    icon: Sprout,
    title: "Welcome to Green City",
    text: "You start with a dry, barren plot in Bangladesh. Your job: turn it green, one tree at a time.",
  },
  {
    icon: Sprout,
    title: "Your first seed",
    text: "You already have mango and guava seeds in your inventory (bottom bar). Tap any brown plot in the 3D world to plant.",
  },
  {
    icon: Droplets,
    title: "Plant, then water",
    text: "Choose a species, plant the seed, then tap your tree and press Water. Your character walks over and waters it.",
  },
  {
    icon: Heart,
    title: "Watch its health",
    text: "Trees need water and nutrition. Green leaves mean healthy — yellow or brown means it needs care. Neglected trees can die.",
  },
  {
    icon: Star,
    title: "Earn XP & Green Points",
    text: "Healthy trees earn XP. Planting gives +20 XP, a mature tree +150 XP. Spend Green Points in the shop for more seeds and medicine.",
  },
  {
    icon: Users,
    title: "Grow together",
    text: "Join a Tree Family, visit friends' gardens, and push your region — then all of Bangladesh — greener.",
  },
];

const KEY = "gc_tutorial_done";

export function Tutorial({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) !== "1") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;
  const current = STEPS[step];
  const Icon = current.icon;
  const last = step === STEPS.length - 1;

  const finish = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
    onDone();
  };

  return (
    <div className="absolute inset-x-0 bottom-24 z-30 flex justify-center px-3 sm:bottom-6">
      <div className="w-full max-w-md rounded-3xl bg-forest-deep/95 p-4 text-cream shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-fresh">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-cream/70">
              Tutorial {step + 1} / {STEPS.length}
            </p>
            <h3 className="font-bold">{current.title}</h3>
          </div>
        </div>
        <p className="mt-2 text-sm text-cream/90">{current.text}</p>
        <div className="mt-3 flex items-center justify-between">
          <button onClick={finish} className="text-xs text-cream/70 underline">
            Skip tutorial
          </button>
          <button
            onClick={() => (last ? finish() : setStep(step + 1))}
            className="inline-flex items-center gap-1 rounded-full bg-cream px-4 py-2 text-sm font-bold text-forest-deep"
          >
            {last ? "Start playing" : "Next"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex gap-1">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-forest-fresh" : "bg-white/25"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
