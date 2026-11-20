import { useId, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import "./CodePane.css";

export interface CodePaneProps {
  /** Names what the code is: "The answer", "A call". */
  title: string;
  code: string;
  /** "json" tints names, strings, numbers and the words true, false and null; "text" leaves the code as written. */
  language?: "json" | "text";
  className?: string;
}

const PART = /("(?:\\.|[^"\\])*")(?=\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],:])/g;
const KINDS = ["key", "string", "literal", "number", "mark"] as const;

function tint(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const match of code.matchAll(PART)) {
    const start = match.index ?? 0;
    if (start > at) out.push(code.slice(at, start));
    const kind = KINDS[match.slice(1).findIndex((group) => group !== undefined)];
    out.push(<span key={start} className={"ds-codepane__" + kind}>{match[0]}</span>);
    at = start + match[0].length;
  }
  if (at < code.length) out.push(code.slice(at));
  return out;
}

/** Code beside the text it belongs to: a titled pane on the sunken ground, set in mono, with JSON tinted by kind. */
export function CodePane({ title, code, language = "json", className }: CodePaneProps) {
  const headId = useId();
  return (
    <figure className={cx("ds-codepane", className)}>
      <figcaption className="ds-codepane__head" id={headId}>{title}</figcaption>
      <pre className="ds-codepane__body" tabIndex={0} role="region" aria-labelledby={headId}>
        <code>{language === "json" ? tint(code) : code}</code>
      </pre>
    </figure>
  );
}
