import type { Metadata } from "next";
import { DocHeader } from "@/components/learn/doc-header";
import { TutorTracks } from "@/components/tutor/tutor-tracks";

export const metadata: Metadata = { title: "Tutor" };

export default function TutorPage() {
  return (
    <main className="sheet">
      <DocHeader
        lede={
          <p>
            A strict tutor that teaches by asking. It finds your level, asks one question at a time, and answers a miss
            with a narrower question instead of the solution. Levels are earned, and lost again if a review shows
            you&apos;ve forgotten.
          </p>
        }
        title="Tutor"
      />
      <div className="table-scroll">
        <TutorTracks />
      </div>
    </main>
  );
}
