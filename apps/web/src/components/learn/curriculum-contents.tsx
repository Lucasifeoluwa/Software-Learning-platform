import Link from "next/link";
import { courseTracks } from "@software-learning/learning-content";
import { CompletedCount, SectionMark } from "@/components/learn/section-mark";
import { partNumeral, sectionsInModule, sectionsInTrack } from "@/lib/numbering";

interface CurriculumContentsProps {
  /** "sections" lists every lesson; "chapters" stops at modules. */
  depth: "chapters" | "sections";
  /** Limit to one part. */
  trackSlug?: string;
  /** Show each part's own heading (off when the page title already names the part). */
  showParts?: boolean;
}

/**
 * The curriculum as a specification's table of contents: Parts, numbered
 * chapters, numbered sections with dotted leaders, and the learner's mark
 * beside every section.
 */
export function CurriculumContents({ depth, showParts = true, trackSlug }: CurriculumContentsProps) {
  const tracks = courseTracks
    .map((track, index) => ({ numeral: partNumeral(index), track }))
    .filter(({ track }) => !trackSlug || track.slug === trackSlug);

  return (
    <div className="toc">
      {tracks.map(({ numeral, track }) => {
        const sections = sectionsInTrack(track.slug);

        return (
          <section aria-labelledby={`part-${track.slug}`} className="toc-part" key={track.slug}>
            {showParts ? (
              <div className="toc-part-head">
                <h2 id={`part-${track.slug}`}>
                  <Link href={`/learn/${track.slug}`}>
                    <span className="toc-part-numeral">Part {numeral}</span>
                    <span className="toc-part-title">{track.title}</span>
                  </Link>
                </h2>
                <p className="toc-part-summary">{track.summary}</p>
                <p className="toc-part-count">
                  {track.modules.length} chapters · {sections.length} sections ·{" "}
                  <CompletedCount lessonIds={sections.map((entry) => entry.lessonId)} /> complete
                </p>
              </div>
            ) : (
              <h2 className="visually-hidden" id={`part-${track.slug}`}>
                Contents of Part {numeral}
              </h2>
            )}

            <ol className="toc-chapters">
              {track.modules.map((learningModule, moduleIndex) => {
                const chapterSections = sectionsInModule(track.slug, learningModule.slug);

                return (
                  <li className="toc-chapter" key={learningModule.slug}>
                    <Link className="toc-row toc-chapter-row" href={`/learn/${track.slug}/${learningModule.slug}`}>
                      <span className="toc-num">{moduleIndex + 1}</span>
                      <span className="toc-title">{learningModule.title}</span>
                      <span aria-hidden="true" className="toc-leader" />
                      <span className="toc-aside">
                        <CompletedCount lessonIds={chapterSections.map((entry) => entry.lessonId)} />
                      </span>
                    </Link>
                    {depth === "sections" ? (
                      <ol className="toc-sections">
                        {chapterSections.map((entry) => (
                          <li key={entry.lessonId}>
                            <Link className="toc-row toc-section-row" href={entry.href}>
                              <SectionMark lessonId={entry.lessonId} />
                              <span className="toc-num">{entry.section}</span>
                              <span className="toc-title">{entry.lesson.title}</span>
                              <span aria-hidden="true" className="toc-leader" />
                              <span className="toc-aside">{entry.lesson.durationMinutes} min</span>
                            </Link>
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
