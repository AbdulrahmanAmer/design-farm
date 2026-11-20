import { useId, useState } from "react";
import { cx } from "../../lib/cx";
import { Icon } from "../primitives/Icon";
import "./SectionNav.css";

export interface SectionNavLink {
  id: string;
  label: string;
  href?: string;
  /** Pages under this one; shown while this link or one of them is current. */
  children?: readonly SectionNavLink[];
}

export interface SectionNavGroup {
  id: string;
  /** A titled group folds; a group without a title is a plain run of links. */
  title?: string;
  /** Folded at first. The group that holds the current page always starts open. */
  closed?: boolean;
  links: readonly SectionNavLink[];
}

export interface SectionNavProps {
  groups: readonly SectionNavGroup[];
  /** The id of the page being read. */
  current?: string;
  /** Called with the link's id instead of following its href. */
  onSelect?: (id: string) => void;
  /** Accessible name of the navigation. */
  label?: string;
  className?: string;
}

const holds = (link: SectionNavLink, id?: string): boolean => link.id === id || !!link.children?.some((child) => holds(child, id));

/** The contents of a manual down the side: runs of text links in folding groups, one level of pages under a link, and one current page. */
export function SectionNav({ groups, current, onSelect, label = "Contents", className }: SectionNavProps) {
  const uid = useId();
  const [folded, setFolded] = useState<ReadonlySet<string>>(
    () => new Set(groups.filter((group) => group.title && group.closed && !group.links.some((item) => holds(item, current))).map((group) => group.id)),
  );
  const toggle = (id: string) =>
    setFolded((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const row = (item: SectionNavLink, nested: boolean) => (
    <li key={item.id}>
      <a
        className={cx("ds-sectionnav__link", nested && "ds-sectionnav__link--nested", item.id === current && "is-current")}
        href={item.href ?? "#" + item.id}
        aria-current={item.id === current ? "page" : undefined}
        onClick={onSelect && ((event) => { event.preventDefault(); onSelect(item.id); })}
      >
        {item.label}
      </a>
      {item.children && holds(item, current) && (
        <ul className="ds-sectionnav__list ds-sectionnav__list--nested">{item.children.map((child) => row(child, true))}</ul>
      )}
    </li>
  );
  return (
    <nav className={cx("ds-sectionnav", className)} aria-label={label}>
      {groups.map((group) => {
        const open = !folded.has(group.id);
        const listId = uid + group.id;
        return (
          <div className="ds-sectionnav__group" key={group.id}>
            {group.title && (
              <h3 className="ds-sectionnav__heading">
                <button type="button" className={cx("ds-sectionnav__fold", open && "is-open")} aria-expanded={open} aria-controls={open ? listId : undefined} onClick={() => toggle(group.id)}>
                  <span>{group.title}</span>
                  <Icon name="chevronRight" size={16} className="ds-sectionnav__chevron" />
                </button>
              </h3>
            )}
            {open && <ul className="ds-sectionnav__list" id={listId}>{group.links.map((item) => row(item, false))}</ul>}
          </div>
        );
      })}
    </nav>
  );
}
