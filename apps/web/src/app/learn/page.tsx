import { ContinueLink } from "@/components/learn/continue-link";
import { CurriculumContents } from "@/components/learn/curriculum-contents";
import { DocHeader } from "@/components/learn/doc-header";
import { allSections } from "@/lib/numbering";

export default function LearnPage() {
  return (
    <main className="sheet">
      <DocHeader
        actions={<ContinueLink />}
        lede={
          <p>
            The language first, then the frontend framework, then backend architecture. {allSections().length} sections
            in curriculum order; the mark beside each one shows where you stand.
          </p>
        }
        title="Contents"
      />
      <CurriculumContents depth="sections" />
    </main>
  );
}
