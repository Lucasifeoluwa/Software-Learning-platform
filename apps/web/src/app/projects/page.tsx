import Link from "next/link";
import { projectPaths } from "@software-learning/learning-content";
import { DocHeader } from "@/components/learn/doc-header";
import { InlineText } from "@/components/learn/inline-text";
import { findSection } from "@/lib/numbering";

export default function ProjectsPage() {
  return (
    <main className="sheet">
      <DocHeader
        lede={<p>Guided builds that connect the parts into one working application. Each step names the sections it puts to use.</p>}
        title="Projects"
      />

      {projectPaths.map((path) => (
        <section aria-labelledby={`project-${path.slug}`} className="doc-section" key={path.slug}>
          <h2 className="section-heading" id={`project-${path.slug}`}>
            {path.title}
          </h2>
          <p className="doc-section-lede">
            <InlineText text={path.summary} /> <span className="muted">{path.level}.</span>
          </p>
          <ol className="steps">
            {path.steps.map((step) => (
              <li className="step" key={step.title}>
                <strong className="step-title">{step.title}</strong>
                <p className="step-detail">
                  <InlineText text={step.detail} />
                </p>
                {step.reinforces.length > 0 ? (
                  <p className="step-refs">
                    Uses{" "}
                    {step.reinforces.map((lessonId, index) => {
                      const ref = findSection(lessonId);
                      return ref ? (
                        <span key={lessonId}>
                          {index > 0 ? ", " : null}
                          <Link href={ref.href}>
                            §{ref.section} {ref.lesson.title}
                          </Link>
                        </span>
                      ) : null;
                    })}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
