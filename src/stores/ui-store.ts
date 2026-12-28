"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type UiState = {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  /** Preferensi "Kurangi animasi" (T4.7.4) — selain prefers-reduced-motion dari OS. */
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;
};

/**
 * State UI murni (bukan data server — itu milik TanStack Query).
 * `skipHydration`: dihidrasi manual setelah mount agar markup SSR = render pertama client.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      reduceMotion: false,
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
    }),
    {
      name: "nexora-ui",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);
