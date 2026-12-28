"use client";

import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";
import { Fragment, type ElementType } from "react";

import { ease } from "@/lib/motion";

type BlurTextProps = {
  text: string;
  className?: string;
  /** Jeda antar kata (detik). */
  delay?: number;
  as?: "h1" | "h2" | "p" | "span";
};

/** Blur Text (terinspirasi React Bits): kata muncul dari blur, sekali saat mount. */
export function BlurText({ text, className, delay = 0.08, as = "h1" }: BlurTextProps) {
  const reduce = useReducedMotion() ?? false;
  const Tag: ElementType = as;
  const words = text.split(" ");

  if (reduce) return <Tag className={className}>{text}</Tag>;

  return (
    <Tag className={cn("text-balance", className)}>
      {/* Teks utuh untuk screen reader (aria-label pada span biasa diabaikan AT) */}
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <Fragment key={`${word}-${i}`}>
            <motion.span
              className="inline-block will-change-[filter,transform,opacity]"
              initial={{ opacity: 0, y: 8, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.5, ease: ease.outExpo, delay: i * delay }}
            >
              {word}
            </motion.span>
            {/* Spasi DI LUAR inline-block: spasi di ujung inline-block dibuang browser */}
            {i < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
