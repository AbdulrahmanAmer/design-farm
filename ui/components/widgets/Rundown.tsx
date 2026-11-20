import { useId, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Icon } from "../primitives/Icon";
import "./Rundown.css";

export interface RundownEntry {
  id: string;
  /** When it happens, as the screen should say it: "09:30", "Step 3", "Tue 14". */
  when: string;
  title: string;
  /** One more line under the title. */
  detail?: ReactNode;
  /** A short fact at the end of the row, e.g. how long it takes or took. Keep it short: the widest one sets the column. */
  trailing?: ReactNode;
}

export interface RundownProps {
  /** In order, earliest first. */
  entries: readonly RundownEntry[];
  /** The entry happening now: it alone leaves the plane. Entries before it read as done, entries after it as to come. Left out: nothing lifts. */
  nowId?: string;
  /** Everything is over: every entry reads as done and nothing lifts. */
  finished?: boolean;
  /** Names the list, e.g. the date. Drawn as a head over one strong rule. */
  title?: string;
  /** A short count beside the title, e.g. "2 of 6 done". */
  summary?: ReactNode;
  /** Accessible name when there is no title. */
  label?: string;
  /** The words on the current entry's mark, a line over its title, e.g. "Now, until 11:15" or "Running". */
  nowLabel?: string;
  className?: string;
}

/** A day's plan or a run's steps in order on a ruled list. The entry happening now is the only thing that leaves the plane. */
export function Rundown({ entries, nowId, finished, title, summary, label, nowLabel = "Now", className }: RundownProps) {
  const headId = useId();
  const nowAt = finished ? -1 : entries.findIndex((entry) => entry.id === nowId);
  return (
    <section className={cx("ds-rundown", className)} aria-labelledby={title ? headId : undefined} aria-label={title ? undefined : label}>
      {title && (
        <header className="ds-rundown__head">
          <h3 className="ds-rundown__heading" id={headId}>{title}</h3>
          {summary && <p className="ds-rundown__summary">{summary}</p>}
        </header>
      )}
      <ol className="ds-rundown__list">
        {entries.map((entry, i) => {
          const done = finished || i < nowAt;
          const now = i === nowAt;
          return (
            <li key={entry.id} className={cx("ds-rundown__entry", done && "is-done", now && "is-now")} aria-current={now ? "step" : undefined}>
              <span className="ds-rundown__when">{entry.when}</span>
              <div className="ds-rundown__body">
                {now && <p className="ds-rundown__now">{nowLabel}</p>}
                <p className="ds-rundown__title">{entry.title}</p>
                {entry.detail && <p className="ds-rundown__detail">{entry.detail}</p>}
              </div>
              <span className="ds-rundown__end">
                {entry.trailing}
                {done && <Icon name="check" size={16} strokeWidth={2} label="Done" className="ds-rundown__tick" />}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
