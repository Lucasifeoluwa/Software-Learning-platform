"use client";

import Link from "next/link";
import { IconArrowRight } from "@/components/learn/icons";
import { allSections } from "@/lib/numbering";
import { useLearnerState } from "@/lib/use-learner-state";

/**
 * The way forward: the first section not yet complete, preferring one already
 * started so a half-done lesson is picked up before a fresh one.
 */
export function ContinueLink({ trackSlug, className = "action-primary" }: { trackSlug?: string; className?: string }) {
  const state = useLearnerState();
  const sections = allSections().filter((entry) => !trackSlug || entry.track.slug === trackSlug);
  const open = sections.filter((entry) => !state.standings[entry.lessonId]?.completed);
  const next = open.find((entry) => state.standings[entry.lessonId]) ?? open[0];

  if (!next) {
    return (
      <Link className={className} href="/review">
        Every section complete. Open review
        <IconArrowRight />
      </Link>
    );
  }

  const started = Object.keys(state.standings).length > 0;

  return (
    <Link className={className} href={next.href}>
      <span>
        {started ? "Continue at" : "Start at"} <span className="action-number">§{next.section}</span> {next.lesson.title}
      </span>
      <IconArrowRight />
    </Link>
  );
}
