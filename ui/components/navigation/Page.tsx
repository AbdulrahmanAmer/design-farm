import type { ReactNode } from "react";
import "./Page.css";

export interface PageProps {
  title: ReactNode;
  says?: ReactNode;
  actions?: ReactNode;
  side?: ReactNode;
  children: ReactNode;
}

export function Page({ title, says, actions, side, children }: PageProps) {
  return (
    <main className="ds-page">
      <header className="ds-page__head">
        <div className="ds-page__words">
          <h1 className="ds-page__title">{title}</h1>
          {says && <p className="ds-page__says">{says}</p>}
        </div>
        {actions}
      </header>
      <div className="ds-page__work">
        <div className="ds-page__main">{children}</div>
        {side && <aside className="ds-page__side">{side}</aside>}
      </div>
    </main>
  );
}
