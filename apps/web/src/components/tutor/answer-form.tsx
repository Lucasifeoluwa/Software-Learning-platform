"use client";

import { type FormEvent, useId, useMemo, useState } from "react";
import { shuffleChoices } from "@software-learning/shared";
import { IconMiss } from "@/components/learn/icons";
import { InlineText } from "@/components/learn/inline-text";

interface AnswerFormProps {
  prompt: string;
  code?: string;
  /** Empty for an answer typed from memory. */
  choices: string[];
  /** Keeps the shuffled order steady while this question is on screen. */
  seed: string;
  /** Earlier wrong answers, struck out. */
  missed?: string[];
  onAnswer: (answer: string) => void;
}

/** One question and nothing after it: no hints, no examples. Remount (with `key`) for a new one. */
export function AnswerForm({ choices, code, missed = [], onAnswer, prompt, seed }: AnswerFormProps) {
  const [value, setValue] = useState("");
  const name = useId();
  const ordered = useMemo(() => shuffleChoices(choices, seed), [choices, seed]);
  const typed = choices.length === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (value.trim()) {
      onAnswer(value);
    }
  }

  return (
    <form className="tutor-form" onSubmit={submit}>
      <fieldset className="question">
        <legend>
          <span>
            <InlineText text={prompt} />
          </span>
        </legend>
        {code ? (
          <pre className="tutor-code">
            <code>{code}</code>
          </pre>
        ) : null}
        {typed ? (
          <label className="tutor-typed">
            <span>Your answer, from memory</span>
            <input
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              onChange={(event) => setValue(event.target.value)}
              spellCheck={false}
              type="text"
              value={value}
            />
            {missed.length > 0 ? <span className="tutor-missed">Not: {missed.join(", ")}</span> : null}
          </label>
        ) : (
          <div className="choices">
            {ordered.map((option) => {
              const wrong = missed.includes(option);
              return (
                <label
                  className={["choice", value === option ? "chosen" : "", wrong ? "miss" : ""].filter(Boolean).join(" ")}
                  key={option}
                >
                  <input
                    checked={value === option}
                    disabled={wrong}
                    name={name}
                    onChange={() => setValue(option)}
                    type="radio"
                    value={option}
                  />
                  <span className="choice-text">
                    <InlineText text={option} />
                  </span>
                  {wrong ? <IconMiss className="choice-icon" title="Already tried" /> : null}
                </label>
              );
            })}
          </div>
        )}
      </fieldset>
      <button className="action-primary" disabled={!value.trim()} type="submit">
        Answer
      </button>
    </form>
  );
}
