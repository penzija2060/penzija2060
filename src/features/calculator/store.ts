import { create } from "zustand";
import { persist } from "zustand/middleware";

import { persistStorage } from "@/lib/storage";

import { clampInputs, type Inputs } from "./model";

type CalculatorState = {
  // `null` until the visitor's stored inputs have been loaded (or when there are none).
  inputs: Inputs | null;
  set: (inputs: Inputs) => void;
};

type Persisted = { inputs?: { age?: unknown; salary?: unknown } | null };

// The visitor's own inputs, kept on this device so step pages can show their cost (spec section 8).
// `skipHydration`: the server never has them, so the first client render must not either, or the
// HTML would not match. The calculator loads them after mount, see CalculatorPanel.
export const useCalculatorStore = create<CalculatorState>()(
  persist(
    (set) => ({
      inputs: null,
      set: (inputs) => set({ inputs }),
    }),
    {
      name: "calculator",
      version: 1,
      storage: persistStorage,
      skipHydration: true,
      partialize: ({ inputs }) => ({ inputs }),
      // Storage is the visitor's to edit: whatever is in it goes through the same clamp as a URL.
      merge: (persisted, current) => {
        const stored = (persisted as Persisted | undefined)?.inputs;
        return { ...current, inputs: stored ? clampInputs(stored) : null };
      },
    },
  ),
);
