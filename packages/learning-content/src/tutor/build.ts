import type { TrackSlug, TutorObjection, TutorProbe, TutorQuestion } from "@software-learning/shared";

/** Options are written answer-first; the app shuffles them. */
type Options = [answer: string, ...wrong: string[]];

interface ChoiceInput {
  prompt: string;
  code?: string;
  options: Options;
  why: string;
  probe: TutorProbe;
  objection?: TutorObjection;
}

interface TypedInput {
  prompt: string;
  code?: string;
  answer: string;
  accept?: string[];
  why: string;
  probe: TutorProbe;
}

/** The four questions every chapter has. */
export interface ChapterQuestions {
  warmUp: ChoiceInput;
  apply: ChoiceInput;
  recall: TypedInput;
  edge: ChoiceInput & { objection: TutorObjection };
}

export function probe(prompt: string, options: Options, because: string, code?: string): TutorProbe {
  return { answer: options[0], because, choices: options, ...(code ? { code } : {}), prompt };
}

export function objection(claim: string, options: Options): TutorObjection {
  return { answer: options[0], choices: options, claim };
}

function choice(id: string, tier: 1 | 2 | 3, input: ChoiceInput): TutorQuestion {
  return {
    answer: input.options[0],
    choices: input.options,
    code: input.code,
    explanation: input.why,
    id,
    kind: "choice",
    objection: input.objection,
    probe: input.probe,
    prompt: input.prompt,
    tier,
  };
}

/** Letters are part of the saved id, so keep them stable: a warm-up, b apply, c recall, d edge. */
export function chapterQuestions(trackSlug: TrackSlug, moduleSlug: string, input: ChapterQuestions): TutorQuestion[] {
  const id = `${trackSlug}/${moduleSlug}`;

  return [
    choice(`${id}/a`, 1, input.warmUp),
    choice(`${id}/b`, 2, input.apply),
    {
      accept: input.recall.accept,
      answer: input.recall.answer,
      choices: [],
      code: input.recall.code,
      explanation: input.recall.why,
      id: `${id}/c`,
      kind: "typed",
      probe: input.recall.probe,
      prompt: input.recall.prompt,
      tier: 2,
    },
    choice(`${id}/d`, 3, input.edge),
  ];
}
