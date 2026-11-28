import { createMMKV } from "react-native-mmkv";
import { createJSONStorage, type StateStorage } from "zustand/middleware";

const mmkv = createMMKV({ id: "penzija2060" });

const mmkvStateStorage: StateStorage = {
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => mmkv.set(name, value),
  removeItem: (name) => {
    mmkv.remove(name);
  },
};

export const persistStorage = createJSONStorage(() => mmkvStateStorage);
