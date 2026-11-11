import { useId, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Icon, type IconName } from "../primitives/Icon";
import "./Status.css";

/* ------------------------------------------------------------ StatusBanner */

export interface StatusBannerProps {
  /** What the state means; picks the disc's tint. */
  tone?: "success" | "danger" | "warn" | "accent" | "neutral";
  icon: IconName;
  /** The state in words, e.g. "Internet is working". */
  title: ReactNode;
  /** One more line under the title. */
  detail?: ReactNode;
  className?: string;
}

/** The one-line answer a screen opens with: a tinted icon disc and the state in words. */
export function StatusBanner({ tone = "success", icon, title, detail, className }: StatusBannerProps) {
  return (
    <div className={cx("ds-status", `ds-status--${tone}`, className)} role="status">
      <span className="ds-status__disc">
        <Icon name={icon} size={24} strokeWidth={2.25} />
      </span>
      <div className="ds-status__text">
        <p className="ds-status__title">{title}</p>
        {detail && <p className="ds-status__detail">{detail}</p>}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Readout */

export interface ReadoutProps {
  label: string;
  icon?: IconName;
  value: ReactNode;
  unit?: string;
  className?: string;
}

/** One measured figure: a small label, a large number and its unit. Lives inside a ReadoutGroup. */
export function Readout({ label, icon, value, unit, className }: ReadoutProps) {
  return (
    <div className={cx("ds-readout", className)}>
      <dt className="ds-readout__label">
        {icon && <Icon name={icon} size={14} strokeWidth={2} />}
        {label}
      </dt>
      <dd className="ds-readout__value">
        {value}
        {unit && <span className="ds-readout__unit">{unit}</span>}
      </dd>
    </div>
  );
}

export interface ReadoutGroupProps {
  /** Names the group, e.g. "Line speed". */
  title: string;
  /** Draws a rule above the group, for when it follows other content on the same surface. */
  divided?: boolean;
  /** Weight of the numbers: bold reads at a glance, light is quieter and wants a larger size. */
  figures?: "bold" | "light";
  children: ReactNode;
  className?: string;
}

/** Figures side by side under one title, split by hairlines. */
export function ReadoutGroup({ title, divided, figures = "bold", children, className }: ReadoutGroupProps) {
  const id = useId();
  return (
    <div className={cx("ds-readouts", `ds-readouts--${figures}`, divided && "ds-readouts--divided", className)}>
      <p className="ds-readouts__title" id={id}>
        {title}
      </p>
      <dl className="ds-readouts__list" aria-labelledby={id}>
        {children}
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------ KeyValueList */

export interface KeyValueRow {
  label: string;
  value: ReactNode;
}

export interface KeyValueListProps {
  rows: readonly KeyValueRow[];
  /** Accessible name for the list. */
  label?: string;
  className?: string;
}

/** Facts as label and value rows with hairlines between them. Put it in a Card with padding "none". */
export function KeyValueList({ rows, label, className }: KeyValueListProps) {
  return (
    <dl className={cx("ds-kv", className)} aria-label={label}>
      {rows.map((row) => (
        <div key={row.label} className="ds-kv__row">
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
