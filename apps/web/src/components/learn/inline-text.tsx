import { Fragment } from "react";

/**
 * Lesson copy marks code with backticks (`useState`, `NEXT_PUBLIC_`). Render
 * those spans as inline code instead of showing the backticks literally.
 * A double-backtick span (`` `x` ``) may contain single backticks.
 */
export function InlineText({ text }: { text: string }) {
  const parts: { code: boolean; value: string }[] = [];
  const pattern = /``\s?([\s\S]+?)\s?``|`([^`]+)`/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text))) {
    if (match.index > last) {
      parts.push({ code: false, value: text.slice(last, match.index) });
    }
    parts.push({ code: true, value: match[1] ?? match[2] ?? "" });
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    parts.push({ code: false, value: text.slice(last) });
  }

  return (
    <>
      {parts.map((part, index) =>
        part.code ? <code key={index}>{part.value}</code> : <Fragment key={index}>{part.value}</Fragment>,
      )}
    </>
  );
}
