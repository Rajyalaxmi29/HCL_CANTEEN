import React from "react";
import { motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";

interface RestaurantSuccessProps {
  onContinue: () => void;
  isDark?: boolean;
  title?: string;
  message?: string;
  continueLabel?: string;
}

const CONFETTI_PARTICLES = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * 360;
  const rad = (angle * Math.PI) / 180;
  const distance = 50 + Math.random() * 20;
  return {
    id: i,
    x: Math.cos(rad) * distance,
    y: Math.sin(rad) * distance,
    color: [
      "#10b981",
      "#34d399",
      "#6ee7b7",
      "#a78bfa",
      "#f472b6",
      "#fbbf24",
      "#38bdf8",
      "#fb923c",
    ][i],
    size: 5 + Math.random() * 3,
    delay: i * 0.04,
  };
});

export const RestaurantSuccess: React.FC<RestaurantSuccessProps> = ({
  onContinue,
  isDark = false,
  title = "Successfully Submitted!",
  message = "Your restaurant details and media have been submitted successfully.",
  continueLabel = "CONTINUE",
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      style={{
        width: "100%",
        maxWidth: "480px",
        padding: "40px 36px 32px",
        border: "1px solid rgba(255, 255, 255, 0.55)",
        borderRadius: "28px",
        background: isDark ? "var(--dashboard-card-surface, rgba(7, 20, 29, 0.84))" : "rgba(255, 255, 255, 0.84)",
        backdropFilter: "blur(18px) saturate(135%)",
        WebkitBackdropFilter: "blur(18px) saturate(135%)",
        boxShadow:
          "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
        color: isDark ? "var(--dashboard-primary, #f5f8fb)" : "#1f2937",
        textAlign: "center",
      }}
    >
      {/* Success icon with confetti */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
        }}
      >
        {/* Confetti particles */}
        {CONFETTI_PARTICLES.map((particle) => (
          <motion.div
            key={particle.id}
            initial={{ opacity: 0, x: 0, y: 0, scale: 1 }}
            animate={{
              opacity: [0, 1, 1, 0],
              x: [0, particle.x * 0.5, particle.x],
              y: [0, particle.y * 0.5, particle.y],
              scale: [0.5, 1, 0.3],
            }}
            transition={{
              duration: 0.9,
              delay: 0.4 + particle.delay,
              ease: "easeOut",
            }}
            style={{
              position: "absolute",
              width: particle.size,
              height: particle.size,
              borderRadius: "50%",
              background: particle.color,
            }}
          />
        ))}

        {/* Checkmark circle */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 20,
            delay: 0.15,
          }}
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "rgba(16, 185, 129, 0.15)",
            border: "2px solid rgba(16, 185, 129, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <motion.div
            animate={{
              scale: [1, 1.08, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CheckCircle2 size={36} color="#10b981" />
          </motion.div>
        </motion.div>
      </div>

      {/* Heading */}
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          color: isDark ? "var(--dashboard-primary, #f5f8fb)" : "#1f2937",
          marginTop: 24,
        }}
      >
        {title}
      </div>

      {/* Supporting message */}
      <div
        style={{
          fontSize: 14,
          color: isDark ? "var(--dashboard-secondary, #d0d9e2)" : "#4b5563",
          lineHeight: 1.5,
          marginTop: 8,
        }}
      >
        {message}
      </div>

      {/* Continue button */}
      <button
        onClick={onContinue}
        style={{
          minHeight: 42,
          width: "100%",
          borderRadius: 12,
          background: "#ffffff",
          color: "#111827",
          fontSize: 13,
          fontWeight: 800,
          letterSpacing: "0.06em",
          marginTop: 32,
          border: "none",
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        {continueLabel}
      </button>
    </motion.div>
  );
};
