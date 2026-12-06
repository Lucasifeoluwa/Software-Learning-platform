import type { ReactNode } from "react";

interface DocHeaderProps {
  /** Wayfinding above the title: a breadcrumb of links, never a label. */
  trail?: ReactNode;
  /** The section designation, e.g. "§3.2" or "Part I". Only when the number tells the reader something. */
  designation?: string;
  title: string;
  lede?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}

/** The opening of every document: where you are, its number, its title, and what it covers. */
export function DocHeader({ actions, designation, lede, meta, title, trail }: DocHeaderProps) {
  return (
    <header className="doc-header">
      {trail ? (
        <nav aria-label="Breadcrumb" className="doc-trail">
          {trail}
        </nav>
      ) : null}
      <h1 className="doc-title">
        {designation ? <span className="doc-designation">{designation}</span> : null}{" "}
        <span className="doc-title-text">{title}</span>
      </h1>
      {lede ? <div className="doc-lede">{lede}</div> : null}
      {meta ? <div className="doc-meta">{meta}</div> : null}
      {actions ? <div className="doc-actions">{actions}</div> : null}
    </header>
  );
}
