"use client";

import * as React from "react";
import { motion } from "motion/react";

interface ShiningTextProps {
  text: string;
  className?: string;
}

export function ShiningText({ text, className = "" }: ShiningTextProps) {
  return (
    <motion.h2
      className={`bg-[linear-gradient(110deg,#ffffff_0%,#ffffff_42%,#fff4b8_50%,#ffffff_58%,#ffffff_100%)] bg-[length:200%_100%] bg-clip-text text-transparent ${className}`}
      initial={{ backgroundPosition: "200% 0" }}
      animate={{ backgroundPosition: "-200% 0" }}
      transition={{
        duration: 5,
        ease: "linear",
      }}
    >
      {text}
    </motion.h2>
  );
}
