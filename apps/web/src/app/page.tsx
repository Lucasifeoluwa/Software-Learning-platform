import Link from "next/link";
import { courseTracks } from "@software-learning/learning-content";
import { ContinueLink } from "@/components/learn/continue-link";
import { CurriculumContents } from "@/components/learn/curriculum-contents";
import { allSections } from "@/lib/numbering";

export default function HomePage() {
  const sections = allSections();
  const chapterCount = courseTracks.reduce((sum, track) => sum + track.modules.length, 0);
  const challengeCount = sections.reduce(
    (sum, entry) => sum + entry.lesson.blocks.filter((block) => block.interactive?.kind === "type-challenge").length,
    0,
  );

  return (
    <main className="sheet cover">
      <header className="cover-head">
        <h1 className="cover-title">
          <span>TypeScript,</span> <span>Next.js,</span> <span>NestJS.</span>
          <span className="cover-title-sub">A curriculum you prove, section by section.</span>
        </h1>
        <div className="cover-abstract">
          <p>
            Three parts, read in order. Every section ends with a test the real TypeScript compiler has to accept and a
            set of review questions. A section is complete only when both pass, and the questions you miss come back in
            review until you get them right twice in a row. The tutor then checks that it stuck: one question at a time, with
            no answer given away.
          </p>
          <dl className="cover-facts">
            <div>
              <dt>Parts</dt>
              <dd>{courseTracks.length}</dd>
            </div>
            <div>
              <dt>Chapters</dt>
              <dd>{chapterCount}</dd>
            </div>
            <div>
              <dt>Sections</dt>
              <dd>{sections.length}</dd>
            </div>
            <div>
              <dt>Compiler tests</dt>
              <dd>{challengeCount}</dd>
            </div>
          </dl>
          <div className="doc-actions">
            <ContinueLink />
            <Link className="action-secondary" href="/learn">
              Full contents
            </Link>
            <Link className="action-secondary" href="/tutor">
              Study with the tutor
            </Link>
          </div>
        </div>
      </header>

      <section aria-labelledby="contents-heading" className="cover-contents">
        <h2 className="section-heading" id="contents-heading">
          Contents
        </h2>
        <CurriculumContents depth="chapters" />
      </section>
    </main>
  );
}
