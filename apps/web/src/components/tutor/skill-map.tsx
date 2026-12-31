"use client";

import { LEVEL_LABEL, overallPercent } from "@software-learning/shared";
import { chapterNumber } from "@/lib/numbering";
import type { SkillRow } from "@/lib/use-tutor";

interface SkillMapProps {
  rows: SkillRow[];
  focusSkillId?: string | null;
  /** When set, each chapter is a button that moves the tutor to it. */
  onChoose?: (skillId: string) => void;
}

/** The skill map: one line per chapter, levels 0-5 as filled steps. */
export function SkillMap({ focusSkillId, onChoose, rows }: SkillMapProps) {
  const percent = overallPercent(rows.map((row) => row.standing.level));

  return (
    <section aria-labelledby="skill-map-heading" className="skill-map">
      <h2 className="skill-map-heading" id="skill-map-heading">
        Skill map <span className="tabular">{percent}%</span>
      </h2>
      <ol className="skill-rows">
        {rows.map(({ skill, standing }) => {
          const current = skill.id === focusSkillId;
          const name = (
            <>
              <span className="skill-num">{chapterNumber(skill.trackSlug, skill.moduleSlug)}</span>
              <span>{skill.title}</span>
            </>
          );

          return (
            <li aria-current={current ? "step" : undefined} className="skill-row" key={skill.id}>
              {onChoose ? (
                <button className="skill-name" onClick={() => onChoose(skill.id)} type="button">
                  {name}
                </button>
              ) : (
                <span className="skill-name">{name}</span>
              )}
              <span className="skill-level tabular">
                <span aria-hidden="true" className={standing.estimated ? "skill-steps estimated" : "skill-steps"}>
                  {[1, 2, 3, 4, 5].map((step) => (
                    <span className={step <= standing.level ? "on" : undefined} key={step} />
                  ))}
                </span>
                {standing.level}/5
              </span>
              <span className="skill-state">
                {current ? "Working on this. " : null}
                {LEVEL_LABEL[standing.level]}
                {standing.estimated ? " (estimated)" : null}
              </span>
              {current ? <span className="skill-next">Next: {standing.next}</span> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
