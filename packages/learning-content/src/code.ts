/**
 * Tag for multi-line code in lesson content. Lets snippets be written as
 * template literals that start on the line after the backtick:
 *
 *   starter: code`
 *   function greet(name: string) {}
 *   `
 *
 * Drops that leading newline and trims trailing whitespace to a single "\n".
 * Escape a literal backtick as \` and a literal ${ as \${.
 */
export function code(strings: TemplateStringsArray, ...values: unknown[]): string {
  const raw = strings.reduce((text, part, index) => text + part + (index < values.length ? String(values[index]) : ""), "");
  return raw.replace(/^\n/, "").replace(/\s*$/, "\n");
}
