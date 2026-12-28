"use client";

import { motion } from "motion/react";

import { pageTransition } from "@/lib/motion";

/** Template di-remount tiap navigasi → transisi halaman halus (fade + naik 8px). */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div variants={pageTransition} initial="initial" animate="animate">
      {children}
    </motion.div>
  );
}
