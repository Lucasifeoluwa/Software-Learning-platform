"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SectionMark } from "@/components/learn/section-mark";
import { sectionsInModule } from "@/lib/numbering";

interface ChapterContentsProps {
  trackSlug: string;
  moduleSlug: string;
  chapterTitle: string;
  chapter: number;
  currentLessonId: string;
  /** The current section's clauses, for in-page jumps. */
  clauses: { id: string; number: string; title: string }[];
}

const WIDE = "(min-width: 1080px)";

/**
 * The chapter's contents beside the lesson: every section with its mark, the
 * current one flagged and opened to its clauses. Open by default on wide
 * screens, a collapsed disclosure on narrow ones.
 */
export function ChapterContents({ chapter, chapterTitle, clauses, currentLessonId, moduleSlug, trackSlug }: ChapterContentsProps) {
  const [open, setOpen] = useState(true);
  const sections = sectionsInModule(trackSlug, moduleSlug);

  useEffect(() => {
    const query = window.matchMedia(WIDE);
    setOpen(query.matches);
    const onChange = (event: MediaQueryListEvent) => setOpen(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <details className="chapter-contents" onToggle={(event) => setOpen(event.currentTarget.open)} open={open}>
      <summary>
        <span className="chapter-contents-label">Chapter {chapter}</span>
        <span className="chapter-contents-title">{chapterTitle}</span>
      </summary>
      <nav aria-label={`Chapter ${chapter} contents`}>
        <Link className="chapter-contents-head" href={`/learn/${trackSlug}/${moduleSlug}`}>
          <span className="chapter-contents-label">Chapter {chapter}</span>
          <span className="chapter-contents-title">{chapterTitle}</span>
        </Link>
        <ol className="chapter-sections">
          {sections.map((entry) => {
            const current = entry.lessonId === currentLessonId;
            return (
              <li className={current ? "current" : undefined} key={entry.lessonId}>
                <Link aria-current={current ? "page" : undefined} className="chapter-section" href={entry.href}>
                  <SectionMark current={current} lessonId={entry.lessonId} />
                  <span className="chapter-section-num">{entry.section}</span>
                  <span className="chapter-section-title">{entry.lesson.title}</span>
                </Link>
                {current ? (
                  <ol className="chapter-clauses">
                    {clauses.map((clause) => (
                      <li key={clause.id}>
                        <a href={`#${clause.id}`}>
                          <span className="chapter-clause-num">{clause.number}</span>
                          {clause.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>
    </details>
  );
}
