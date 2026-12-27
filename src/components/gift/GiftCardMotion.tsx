"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface GiftCardMotionProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
  tilt?: number;
  interactiveHover?: boolean;
}

export function GiftCardMotion({
  children,
  delay = 0,
  className = "",
  immediate = false,
  tilt = 0,
  interactiveHover = true,
}: GiftCardMotionProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, delay: Math.min(delay, 0.15) }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  const targetState = { opacity: 1, y: 0, scale: 1, rotate: 0 };
  const initialState = { opacity: 0, y: 34, scale: 0.96, rotate: tilt };
  const transition = {
    duration: 0.62,
    delay,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  return (
    <motion.div
      initial={initialState}
      animate={immediate ? targetState : undefined}
      whileInView={immediate ? undefined : targetState}
      viewport={immediate ? undefined : { once: true, amount: 0.14 }}
      whileHover={
        interactiveHover
          ? { y: -3, transition: { duration: 0.24, ease: "easeOut" } }
          : undefined
      }
      transition={transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}
