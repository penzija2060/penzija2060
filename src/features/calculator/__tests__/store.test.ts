import { persistStorage } from "@/lib/storage";

import { DEFAULT_INPUTS } from "../model";
import { useCalculatorStore } from "../store";

// jest-expo has no MMKV; the library's mock keeps values in memory. The key is `calculator`.
const STORAGE_KEY = "calculator";

beforeEach(() => {
  useCalculatorStore.setState({ inputs: null });
});

test("the store starts empty: nothing is read from storage until rehydrate is called", () => {
  expect(useCalculatorStore.getState().inputs).toBeNull();
});

test("set writes the inputs to storage, and rehydrate reads them back", async () => {
  useCalculatorStore.getState().set({ age: 51, salary: 34570 });
  expect(await persistStorage?.getItem(STORAGE_KEY)).toEqual({
    state: { inputs: { age: 51, salary: 34570 } },
    version: 1,
  });
  await useCalculatorStore.persist.rehydrate();
  expect(useCalculatorStore.getState().inputs).toEqual({ age: 51, salary: 34570 });
});

test("what storage holds goes through the same clamp as a link", async () => {
  await persistStorage?.setItem(STORAGE_KEY, {
    state: { inputs: { age: "abc", salary: 1e12 } },
    version: 1,
  });
  await useCalculatorStore.persist.rehydrate();
  expect(useCalculatorStore.getState().inputs).toEqual({
    age: DEFAULT_INPUTS.age,
    salary: 300000,
  });
});
