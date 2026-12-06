import type { Lesson, LessonBlock } from "@software-learning/shared";
import { IconLink } from "@/components/learn/icons";
import { InlineText } from "@/components/learn/inline-text";
import { LoopFlow } from "@/components/learn/loop-flow";
import { LoopRunner } from "@/components/learn/loop-runner";
import { TypeChallenge } from "@/components/learn/type-challenge";
import { toChallengeId } from "@/lib/challenge-progress";
import { clauseNumber } from "@/lib/numbering";

/** Anchor id for a clause, shared with the contents so links line up. */
export function clauseId(index: number): string {
  return `clause-${index + 1}`;
}

/** Heading text for a clause; a generic challenge title becomes the section's compiler test. */
export function clauseTitle(block: LessonBlock): string {
  if (block.interactive?.kind !== "type-challenge") {
    return block.title;
  }
  if (block.title === "Final challenge") {
    return "Final compiler test";
  }
  return block.title === "Make it compile" || block.title === "Practice challenge" ? "Compiler test" : block.title;
}

/**
 * A lesson's blocks as numbered clauses: each gets its number in the margin
 * (a deep link to itself), a heading, the reading text, and its figure: an
 * example, a walkthrough, a runnable loop, or the compiler test.
 */
export function LessonBlocks({ lesson, lessonId, section }: { lesson: Lesson; lessonId: string; section: string }) {
  return (
    <div className="clauses">
      {lesson.blocks.map((block, index) => {
        const number = clauseNumber(section, index);
        const id = clauseId(index);

        return (
          <section aria-labelledby={`${id}-heading`} className={`clause clause-${block.kind}`} id={id} key={block.id}>
            <h2 className="clause-heading" id={`${id}-heading`}>
              <a aria-label={`Link to clause ${number}`} className="clause-num" href={`#${id}`}>
                <span>{number}</span>
                <IconLink />
              </a>
              <span>{clauseTitle(block)}</span>
            </h2>
            <p className="clause-body">
              <InlineText text={block.body} />
            </p>

            {block.code ? (
              <figure className="example">
                <figcaption>
                  <span>Example {number}</span>
                  <span className="example-lang">TypeScript</span>
                </figcaption>
                <pre>
                  <code>{block.code}</code>
                </pre>
              </figure>
            ) : null}

            {block.visual?.kind === "loop-flow" ? (
              <figure className="example">
                <figcaption>
                  <span>Walkthrough {number}</span>
                </figcaption>
                <LoopFlow visual={block.visual} />
              </figure>
            ) : null}

            {block.interactive?.kind === "loop-runner" ? (
              <figure className="example">
                <figcaption>
                  <span>Run it {number}</span>
                  <span className="example-lang">{block.interactive.loopType}</span>
                </figcaption>
                <LoopRunner interactive={block.interactive} />
              </figure>
            ) : null}

            {block.interactive?.kind === "type-challenge" ? (
              <TypeChallenge
                challenge={block.interactive}
                challengeId={toChallengeId(lessonId, block.id)}
                number={number}
              />
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
