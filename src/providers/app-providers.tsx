"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useUiStore } from "@/stores/ui-store";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
          mutations: { retry: 0 },
        },
      }),
  );
  const reduceMotion = useUiStore((s) => s.reduceMotion);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);
  // Preferensi pengguna juga mematikan animasi CSS (lihat [data-reduce-motion] di globals.css)
  useEffect(() => {
    if (reduceMotion) document.documentElement.dataset.reduceMotion = "true";
    else delete document.documentElement.dataset.reduceMotion;
  }, [reduceMotion]);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        {/* "user": hormati prefers-reduced-motion OS; "always": preferensi "Kurangi animasi" di profil */}
        <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
          <TooltipProvider delayDuration={300}>
            {children}
            <Toaster position="top-center" richColors={false} closeButton />
          </TooltipProvider>
        </MotionConfig>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
