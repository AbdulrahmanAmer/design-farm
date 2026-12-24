import type { HTMLAttributes } from "react";
import { cx } from "../../lib/cx";
import "./Badge.css";

export type BadgeTone = "accent" | "success" | "danger" | "warn" | "neutral";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** solid = filled chip ("Package design"), soft = tinted label ("High"). */
  variant?: "solid" | "soft";
  size?: "xs" | "sm" | "md";
}

/** Chips, tags, priority labels and micro badges ("NEW", "xls"). */
export function Badge({ tone = "accent", variant = "soft", size = "sm", className, ...rest }: BadgeProps) {
  return <span className={cx("ds-badge", `ds-badge--${tone}`, `ds-badge--${variant}`, `ds-badge--${size}`, className)} {...rest} />;
}

export interface StatusDotProps {
  tone?: "online" | "attention" | "accent" | "danger";
  ring?: "none" | "halo";
  label?: string;
  className?: string;
}

export function StatusDot({ tone = "online", ring = "none", label, className }: StatusDotProps) {
  return (
    <span
      className={cx("ds-dot", `ds-dot--${tone}`, `ds-dot--${ring}`, className)}
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
