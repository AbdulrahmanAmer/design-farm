import { useId, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Icon } from "../primitives/Icon";
import "./DefinitionList.css";

export interface Definition {
  /** The name as the code writes it; set in mono. */
  name: string;
  /** Its type in plain words: "string", "array of integers". */
  type?: string;
  /** One short mark after the type: "Required", "With show". */
  flag?: string;
  /** What it is, in sentences. Links, <code> and <p> inside are styled. */
  text: ReactNode;
  /** The fields inside it, folded behind one button until asked for. */
  fields?: readonly Definition[];
}

export interface DefinitionListProps {
  /** Names the list: "Inputs", "Answer". */
  title?: string;
  items: readonly Definition[];
  /** Names of the items whose fields start open. */
  open?: readonly string[];
  /** What the fold button calls an item's fields: it reads "Show child inputs" and "Hide child inputs". */
  fieldsLabel?: string;
  className?: string;
}

function Entry({ item, startOpen, fieldsLabel }: { item: Definition; startOpen: boolean; fieldsLabel: string }) {
  const [open, setOpen] = useState(startOpen);
  const fieldsId = useId();
  return (
    <div className="ds-deflist__row">
      <dt className="ds-deflist__term">
        <code className="ds-deflist__name">{item.name}</code>
        {item.type && <span className="ds-deflist__type">{item.type}</span>}
        {item.flag && <span className="ds-deflist__flag">{item.flag}</span>}
      </dt>
      <dd className="ds-deflist__text">
        <div className="ds-deflist__prose">{item.text}</div>
        {item.fields && (
          <button type="button" className="ds-deflist__fold" aria-expanded={open} aria-controls={open ? fieldsId : undefined} onClick={() => setOpen(!open)}>
            <Icon name={open ? "minus" : "plus"} size={14} strokeWidth={2} />
            {open ? "Hide" : "Show"} {fieldsLabel}
          </button>
        )}
        {item.fields && open && (
          <dl className="ds-deflist__fields" id={fieldsId}>
            {item.fields.map((field) => (
              <Entry key={field.name} item={field} startOpen={false} fieldsLabel={fieldsLabel} />
            ))}
          </dl>
        )}
      </dd>
    </div>
  );
}

/** Reference entries for names the code uses: name and type on one line, the long text under it, one rule between entries. Use it instead of a table whenever a cell would run past three lines. */
export function DefinitionList({ title, items, open = [], fieldsLabel = "fields", className }: DefinitionListProps) {
  const headId = useId();
  return (
    <section className={cx("ds-deflist", className)} aria-labelledby={title ? headId : undefined}>
      {title && <h3 className="ds-deflist__title" id={headId}>{title}</h3>}
      <dl className="ds-deflist__rows">
        {items.map((item) => (
          <Entry key={item.name} item={item} startOpen={open.includes(item.name)} fieldsLabel={fieldsLabel} />
        ))}
      </dl>
    </section>
  );
}
