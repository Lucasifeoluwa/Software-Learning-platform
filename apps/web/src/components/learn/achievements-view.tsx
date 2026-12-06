"use client";

import { ACHIEVEMENTS } from "@software-learning/shared";
import { DocHeader } from "@/components/learn/doc-header";
import { IconLock, IconSeal } from "@/components/learn/icons";
import { useLearnerState } from "@/lib/use-learner-state";

export function AchievementsView() {
  const state = useLearnerState();
  const earned = new Set(state.achievementCodes);
  const unlockedCount = ACHIEVEMENTS.filter((achievement) => earned.has(achievement.code)).length;

  return (
    <>
      <DocHeader
        lede={
          <p>
            {unlockedCount} of {ACHIEVEMENTS.length} earned.{" "}
            {state.source === "server" ? "Synced from your account." : "Keep completing sections to earn the rest."}
          </p>
        }
        title="Achievements"
      />

      <ul className="seals">
        {ACHIEVEMENTS.map((achievement) => {
          const unlocked = earned.has(achievement.code);
          return (
            <li className={unlocked ? "seal earned" : "seal"} key={achievement.code}>
              <span className="seal-icon">{unlocked ? <IconSeal title="Earned" /> : <IconLock title="Not earned yet" />}</span>
              <span className="seal-body">
                <strong>{achievement.title}</strong>
                <span>{achievement.description}</span>
              </span>
              <span className="seal-state">{unlocked ? "Earned" : "Not yet"}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
