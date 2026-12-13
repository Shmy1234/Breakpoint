"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";

interface MotionButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  icon?: React.ReactNode;
}

export function MotionButton({
  children,
  variant = "primary",
  href,
  onClick,
  type = "button",
  disabled = false,
  className = "",
  ariaLabel,
  icon
}: MotionButtonProps) {
  const prefersReduced = useReducedMotion();

  const baseStyle =
    variant === "primary"
      ? {
          backgroundColor: "var(--bp-accent)",
          color: "var(--bp-accent-fg)",
          borderColor: "var(--bp-accent)"
        }
      : variant === "secondary"
        ? {
            backgroundColor: "var(--bp-surface)",
            color: "var(--bp-text)",
            borderColor: "var(--bp-divider)"
          }
        : {
            backgroundColor: "transparent",
            color: "var(--bp-text)",
            borderColor: "transparent"
          };

  const sharedClass = `inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-md border text-sm font-medium cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${className}`;

  const hoverAnim = prefersReduced ? { opacity: 0.9 } : { y: -1.5 };
  const tapAnim = prefersReduced ? { opacity: 0.85 } : { scale: 0.97 };
  const transition = prefersReduced
    ? { duration: 0.12 }
    : { type: "spring" as const, stiffness: 520, damping: 28, mass: 0.6 };

  const content = (
    <>
      <span>{children}</span>
      {icon && (
        <motion.span
          className="inline-flex items-center"
          variants={prefersReduced ? undefined : { rest: { x: 0 }, hover: { x: 3 } }}
          transition={{ duration: 0.14 }}
        >
          {icon}
        </motion.span>
      )}
    </>
  );

  if (href) {
    return (
      <motion.div
        initial="rest"
        whileHover="hover"
        whileTap={tapAnim}
        animate="rest"
        className="inline-block"
      >
        <motion.div whileHover={hoverAnim} transition={transition}>
          <Link
            href={href}
            prefetch={href.startsWith("/api/") ? false : undefined}
            aria-label={ariaLabel}
            style={baseStyle}
            className={sharedClass}
          >
            {content}
          </Link>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      style={baseStyle}
      className={sharedClass}
      initial="rest"
      whileHover={disabled ? undefined : hoverAnim}
      whileTap={disabled ? undefined : tapAnim}
      transition={transition}
    >
      {content}
    </motion.button>
  );
}
