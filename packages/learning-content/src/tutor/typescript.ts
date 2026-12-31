import { type ChapterQuestions, objection, probe } from "./build.ts";

export const typescriptTutor: Record<string, ChapterQuestions> = {
  foundations: {
    warmUp: {
      prompt: "This compiles with no errors, then runs in the browser. What is left of the `: number` at runtime?",
      code: `const xp: number = 40;`,
      options: [
        "Nothing. The types are removed before it runs",
        "A check that throws if `xp` stops being a number",
        "A hidden `type` property on the value",
        "A comment the browser reads for hints",
      ],
      why: "Types are erased. The browser only ever receives JavaScript, so annotations can't check anything while the program runs.",
      probe: probe(
        "Browsers have never been able to parse `: number`. So what must have happened to the file before it reached one?",
        ["It was turned into plain JavaScript", "It was wrapped in a TypeScript runtime", "It was sent unchanged"],
        "A browser only receives plain JavaScript. Now ask yourself what plain JavaScript could still know about `: number`.",
      ),
    },
    apply: {
      prompt: "What does this log?",
      code: `const scores = [10, 20, 30];
for (const i in scores) {
  console.log(typeof i);
  break;
}`,
      options: ["`string`", "`number`", "`undefined`", "`object`"],
      why: "`for...in` walks property keys, and property keys are strings, so `i` is `\"0\"`. Use `for...of` for the values, or a counted `for` loop for a numeric index.",
      probe: probe(
        "`for...in` works on any object, such as `{ title: \"Loops\" }`. What does it hand you on each turn?",
        ["A property key", "A property value", "A key and value pair"],
        "It hands you keys. An array is an object too, so think about what kind of thing its keys are.",
      ),
    },
    recall: {
      prompt: "Type the type TypeScript gives `lesson.minutes` when you hover over it, in strict mode.",
      code: `interface Lesson {
  title: string;
  minutes?: number;
}
declare const lesson: Lesson;
lesson.minutes;`,
      answer: "number | undefined",
      why: "An optional property may be missing, and reading a missing property gives `undefined`. Strict mode makes you deal with that before using it as a number.",
      probe: probe(
        "`const lesson: Lesson = { title: \"Loops\" }` is allowed. What do you get if you read `lesson.minutes`?",
        ["`undefined`", "`0`", "A runtime error"],
        "Right, that read is legal and gives `undefined`. The type has to describe every value the read can produce.",
      ),
    },
    edge: {
      prompt: "`const` is on the array. Which line does the compiler reject?",
      code: `const tags: string[] = ["ts"];
tags.push("next");   // A
tags[0] = "nest";    // B
tags = ["docker"];   // C`,
      options: ["Only C", "A, B and C", "A and C", "None of them"],
      why: "`const` stops the variable from being reassigned. It says nothing about the array's contents. To freeze those in the type system, use `readonly string[]`.",
      probe: probe(
        "Think of `tags` as a label tied to an array. Which of these unties the label and ties it to something else?",
        ["`tags = [...]`", "`tags.push(...)`", "`tags[0] = ...`"],
        "Only assignment moves the label. The other two change what is inside the same array.",
      ),
      objection: objection("A teammate says: \"`const` means constant, so `push` must be an error too.\" What's the best reply?", [
        "`const` fixes which array the name points to, not what the array holds",
        "`push` is allowed because it returns a new array and leaves `tags` alone",
        "`push` is an error, but only at runtime",
      ]),
    },
  },

  "types-and-functions": {
    warmUp: {
      prompt: "In strict mode, what does the compiler say about this function?",
      code: `function double(n) {
  return n * 2;
}`,
      options: [
        "Error: `n` implicitly has an `any` type",
        "Nothing. It infers `n: number` from the `* 2`",
        "Error: the return type is missing",
        "Nothing. It treats `n` as `unknown`",
      ],
      why: "TypeScript doesn't infer a declared function's parameters from its body, so an unannotated parameter would be `any`. Strict mode turns that into an error. Return types are inferred.",
      probe: probe(
        "Someone could call `double(\"4\")` from another file. Looking only at the declaration, what tells TypeScript that is wrong?",
        ["Nothing in the declaration does", "The name `double`", "The `return` statement"],
        "Exactly: the declaration makes no promise about `n`. Think about which side has to be told, inputs or outputs.",
      ),
    },
    apply: {
      prompt: "You add the return type `: string`. Where does the error show up?",
      code: `function label(done: boolean): string {
  if (done) {
    return "Complete";
  }
}`,
      options: [
        "On `label` itself: a path ends without returning a string",
        "At every call to `label`",
        "Nowhere. The missing case returns an empty string",
        "On `if (done)`, because it has no `else` keyword",
      ],
      why: "When `done` is false the function falls off the end and returns `undefined`. With an annotated return type the mistake is reported at its source. Without one, callers would get `string | undefined` and the error would appear far away.",
      probe: probe(
        "What does `label(false)` evaluate to when this runs?",
        ["`undefined`", "`\"\"`", "`false`"],
        "It evaluates to `undefined`, which breaks the promise. Who made the promise: the function or its callers?",
      ),
    },
    recall: {
      prompt: "Type the return type TypeScript infers for `log`.",
      code: `function log(message: string) {
  console.log(message);
}`,
      answer: "void",
      why: "A function that returns nothing is inferred as `void`: \"don't use the result\".",
      probe: probe(
        "What would a caller usefully do with the result of `log(\"hi\")`?",
        ["Nothing, there is no result to use", "Read the message back", "Check whether it is `null`"],
        "There is nothing to use, and TypeScript has a word for exactly that.",
      ),
    },
    edge: {
      prompt: "The callback type takes two parameters and yours takes one. Does this compile?",
      code: `function each(items: string[], run: (item: string, index: number) => void) {
  items.forEach(run);
}
each(["a"], (item) => console.log(item));`,
      options: [
        "Yes. A callback may ignore parameters it doesn't need",
        "No. The parameter counts must match",
        "No. `index` must be accepted, even if unused",
        "Yes, but `index` is passed as `undefined`",
      ],
      why: "Accepting fewer parameters is safe: the caller passes both and the extra one is ignored. The reverse, requiring more than the caller passes, is an error.",
      probe: probe(
        "`[\"a\"].map((x) => x)` is everyday code, yet `map` passes three arguments. What happens to the two you don't name?",
        ["They are passed and ignored", "`map` throws", "They are `null`"],
        "Ignoring extras does no harm. Apply that to `run`.",
      ),
      objection: objection("\"Then a callback that needs three parameters should be fine as well.\" Is it?", [
        "No. `each` only promises two, so the third would be missing",
        "Yes. TypeScript never compares the number of parameters in a callback",
        "Yes, as long as the third is a string",
      ]),
    },
  },

  narrowing: {
    warmUp: {
      prompt: "What type does `id` have on the last line?",
      code: `function show(id: string | number) {
  if (typeof id === "string") {
    return id.toUpperCase();
  }
  return id;
}`,
      options: ["`number`", "`string | number`", "`string`", "`never`"],
      why: "The `if` returned for every string, so the only possibility left after it is `number`. TypeScript follows control flow, including early returns.",
      probe: probe(
        "Call `show(\"abc\")`. Does it ever reach the last line?",
        ["No, it returns inside the `if`", "Yes, after the `if` finishes", "Only if the string is empty"],
        "So strings never get there. What is left of the union?",
      ),
    },
    apply: {
      prompt: "`count` can legitimately be 0. What's wrong with this?",
      code: `function badge(count: number | undefined) {
  if (count) {
    return \`\${count} new\`;
  }
  return "Unknown";
}`,
      options: [
        "`badge(0)` returns \"Unknown\", because 0 is falsy",
        "It doesn't compile, because `count` isn't a boolean",
        "`badge(undefined)` throws",
        "`count` is still `number | undefined` inside the `if`",
      ],
      why: "A truthiness check removes `undefined`, but it also drops `0`, `\"\"` and `NaN`. Say what you mean: `if (count !== undefined)`.",
      probe: probe(
        "Which of these does `if (value)` skip?",
        ["Both `undefined` and `0`", "Only `undefined`", "Only `0`"],
        "It skips every falsy value. Is each of them \"Unknown\" here?",
      ),
    },
    recall: {
      prompt: "Every case is handled. Type the type of `status` in the default branch.",
      code: `type Status = "open" | "done";
function text(status: Status) {
  switch (status) {
    case "open": return "Open";
    case "done": return "Done";
    default: return status;
  }
}`,
      answer: "never",
      why: "With every member ruled out, nothing is left, and the type of \"nothing\" is `never`. That's why assigning to a `never` variable there makes a forgotten case a compile error.",
      probe: probe(
        "Remove \"open\" and \"done\" from `\"open\" | \"done\"`. How many values are left?",
        ["None", "One", "Any string"],
        "None. TypeScript has a type with no values at all.",
      ),
    },
    edge: {
      prompt: "Both members have `kind`, and you check it. Why does reading `entry.text` still fail to compile?",
      code: `type Entry =
  | { kind: string; score: number }
  | { kind: "note"; text: string };

function read(entry: Entry) {
  if (entry.kind === "note") {
    return entry.text; // error
  }
}`,
      options: [
        "`kind: string` could also be \"note\", so the check can't rule out either member",
        "`===` never narrows a union, only `typeof` and `in` can do that",
        "`text` has to exist on every member before you may check `kind`",
        "The function has no `else`, so the check isn't finished",
      ],
      why: "A discriminant has to be a literal type on each member. A plain `string` includes \"note\", so when `kind` is \"note\" the value could still be either one.",
      probe: probe(
        "Is `{ kind: \"note\", score: 5 }` a valid first member?",
        ["Yes, \"note\" is a string", "No, \"note\" belongs to the second member", "No, `score` isn't allowed with \"note\""],
        "It is valid. So what does seeing \"note\" tell you about which member you have?",
      ),
      objection: objection("\"Just write `(entry as any).text` and move on.\" What's the real fix?", [
        "Give the first member a literal such as `kind: \"score\"`",
        "Make `text` an optional property on both of the members",
        "Change both to `kind: string`",
      ]),
    },
  },

  "type-operators": {
    warmUp: {
      prompt: "What does `Lesson[\"title\"]` mean?",
      code: `interface Lesson {
  title: string;
  minutes: number;
}
type T = Lesson["title"];`,
      options: [
        "The type of the `title` property, so `string`",
        "The value stored in `title`",
        "The literal type `\"title\"`",
        "An array of `Lesson` indexed by title",
      ],
      why: "This is indexed access: it looks up a property's type inside another type. If `title` changes, `T` follows.",
      probe: probe(
        "`Lesson` is an interface. While the program runs, is there a `Lesson` object to read a value from?",
        ["No, interfaces only exist in the type system", "Yes, one per file", "Yes, once it is imported"],
        "No value exists. So what kind of thing can looking up `title` give you back?",
      ),
    },
    apply: {
      prompt: "You want `TrackSlug` to be `\"ts\" | \"next\"`, derived from the array. What's missing?",
      code: `const slugs = ["ts", "next"];
type TrackSlug = (typeof slugs)[number]; // string`,
      options: [
        "`as const` on the array",
        "`keyof` in front of `typeof`",
        "`readonly` in front of `slugs`",
        "`[0]` in place of `[number]`",
      ],
      why: "Without `as const` the array is inferred as `string[]`, because you could push any string later. `as const` keeps the literal types and makes it read-only.",
      probe: probe(
        "With `const slugs = [\"ts\", \"next\"]`, is `slugs.push(\"anything\")` allowed?",
        ["Yes", "No, `slugs` is const", "No, only \"ts\" and \"next\" are"],
        "It's allowed, so TypeScript can't promise only two values. What would let it promise that?",
      ),
    },
    recall: {
      prompt: "Type the union that `K` stands for.",
      code: `const user = { name: "Ada", age: 36 };
type K = keyof typeof user;`,
      answer: "\"name\" | \"age\"",
      accept: ["name | age"],
      why: "`typeof user` gives the object's type, and `keyof` gives a union of its property names as string literals.",
      probe: probe(
        "`typeof user` here is `{ name: string; age: number }`. Is `keyof` about the left side of each colon or the right?",
        ["The left", "The right", "Both"],
        "The left side. Write those down as a union.",
      ),
    },
    edge: {
      prompt: "Both versions compile. What is the type of `a.home` and `b.home`?",
      code: `type Routes = Record<string, string | string[]>;

const a: Routes = { home: "/" };
const b = { home: "/" } satisfies Routes;`,
      options: [
        "`a.home` is `string | string[]`, `b.home` is `string`",
        "Both are `string | string[]`",
        "Both are `string`",
        "`a.home` is `string`, `b.home` is `string | string[]`",
      ],
      why: "An annotation replaces what TypeScript inferred with the type you wrote. `satisfies` only checks the value against the type and keeps the more precise inferred type.",
      probe: probe(
        "After `const x: string | number = 5` is passed around as declared, which does the annotation describe?",
        ["Everything you allowed", "Only the value you happened to give", "Nothing, it's a comment"],
        "An annotation states what's allowed. Which of `a` and `b` has one?",
      ),
      objection: objection("\"So `satisfies` is just a safer spelling of `as`.\" Is it?", [
        "No. `as` overrides the compiler, `satisfies` is checked by it",
        "Yes. Both skip the check",
        "Yes, but `satisfies` also checks the value again at runtime",
      ]),
    },
  },

  generics: {
    warmUp: {
      prompt: "Why write `first<T>(items: T[]): T | undefined` instead of `first(items: any[]): any`?",
      options: [
        "The caller's element type is carried through to the result",
        "It runs faster, because the type is known",
        "It checks the element types at runtime",
        "It allows arrays of mixed types, which `any[]` doesn't",
      ],
      why: "A type parameter links input to output. Pass `string[]` and you get `string | undefined` back. With `any`, that knowledge is thrown away.",
      probe: probe(
        "With the `any` version, does `first([\"a\"]).toFixed()` compile?",
        ["Yes, and it then fails at runtime", "No, strings have no `toFixed`", "Yes, and it works"],
        "It compiles, because the link between input and output was lost. What does `T` keep?",
      ),
    },
    apply: {
      prompt: "Why does this fail to compile?",
      code: `function idOf<T>(item: T) {
  return item.id;
}`,
      options: [
        "`T` could be any type, including ones with no `id`",
        "Generic functions must declare a return type",
        "`T` has to be passed explicitly, as in `idOf<Lesson>()`",
        "`item` needs to be an array",
      ],
      why: "Inside the function you may only rely on what every possible `T` has. Add a constraint, `<T extends { id: string }>`, to require it.",
      probe: probe(
        "Is `idOf(42)` allowed by the signature as written?",
        ["Yes, `T` becomes a number type", "No, 42 has no `id`", "No, `T` must be an object"],
        "It's allowed. So what can the function body safely assume about `item`?",
      ),
    },
    recall: {
      prompt: "Type the type of `minutes`.",
      code: `function pluck<T, K extends keyof T>(item: T, key: K): T[K] {
  return item[key];
}
declare const lesson: { title: string; minutes: number };
const minutes = pluck(lesson, "minutes");`,
      answer: "number",
      why: "`K` is inferred as the literal `\"minutes\"`, so `T[K]` is `Lesson[\"minutes\"]`, which is `number`.",
      probe: probe(
        "What is `K` in this call?",
        ["The literal type `\"minutes\"`", "`string`", "`\"title\" | \"minutes\"`"],
        "It's that exact key. Now look up `T[K]`.",
      ),
    },
    edge: {
      prompt: "This compiles with `T` used once. What does that tell you?",
      code: `function log<T>(value: T): void {
  console.log(value);
}`,
      options: [
        "The generic does nothing. `value: unknown` is just as precise",
        "`T` should be constrained with `extends object`",
        "The caller now gets a result typed to match the argument",
        "It's needed, or `value` would be `any`",
      ],
      why: "A type parameter earns its place by relating two things, such as two arguments or an argument and the result. Used once, it relates nothing.",
      probe: probe(
        "After `log(\"hi\")`, where does the information \"T was a string\" end up?",
        ["Nowhere, it isn't used again", "In the return type", "In `console.log`"],
        "It goes nowhere. So what was the parameter for?",
      ),
      objection: objection("\"But `first<T>(items: T[]): T | undefined` also has one type parameter.\" What's the difference?", [
        "There `T` appears in the input and the output, so it links them",
        "Arrays always need generics, whatever the function returns",
        "There's no difference. That one is pointless too",
      ]),
    },
  },

  "advanced-types": {
    warmUp: {
      prompt: "What does this mapped type do to an object type?",
      code: `type Flags<T> = { [K in keyof T]: boolean };`,
      options: [
        "Keeps every key and makes every value type `boolean`",
        "Keeps only the keys whose value is `boolean`",
        "Adds one key, `K`, of type `boolean`",
        "Turns the object into a union of booleans",
      ],
      why: "`[K in keyof T]` loops over the keys. What follows the colon is the new type for each one.",
      probe: probe(
        "For `{ a: string; b: number }`, how many times does `K in keyof T` go round?",
        ["Twice, once per key", "Once", "Once per `boolean` key"],
        "Once per key. What is written for each one?",
      ),
    },
    apply: {
      prompt: "What is `Unwrap<Promise<string>>`?",
      code: `type Unwrap<T> = T extends Promise<infer V> ? V : T;`,
      options: ["`string`", "`Promise<string>`", "`unknown`", "`never`"],
      why: "`Promise<string>` matches the pattern `Promise<infer V>`, so `V` captures `string` and the true branch returns it.",
      probe: probe(
        "Line `Promise<string>` up against the pattern `Promise<infer V>`. What sits where `V` is?",
        ["`string`", "`Promise`", "Nothing"],
        "You've found `V`. Which branch is taken, and what does it return?",
      ),
    },
    recall: {
      prompt: "Type the union that `Handler` stands for.",
      code: `type Name = "open" | "close";
type Handler = \`on\${Capitalize<Name>}\`;`,
      answer: "\"onOpen\" | \"onClose\"",
      accept: ["onOpen | onClose"],
      why: "A template literal type is applied to each member of a union, so you get one string per event name.",
      probe: probe(
        "What does `Capitalize<\"open\">` give?",
        ["`\"Open\"`", "`\"OPEN\"`", "`\"onOpen\"`"],
        "Now put `on` in front, once for each name.",
      ),
    },
    edge: {
      prompt: "What is `ToArray<string | number>`?",
      code: `type ToArray<T> = T extends unknown ? T[] : never;`,
      options: ["`string[] | number[]`", "`(string | number)[]`", "`never`", "`unknown[]`"],
      why: "A conditional type on a bare type parameter distributes: it runs once per union member and joins the results. Wrap both sides in brackets, `[T] extends [unknown]`, to switch that off.",
      probe: probe(
        "`Exclude<\"a\" | \"b\", \"a\">` is built as `T extends U ? never : T` and gives `\"b\"`. For that to work, how must the union be tested?",
        ["One member at a time", "As a whole", "Only its first member"],
        "One at a time. Run `ToArray` that way and join the results.",
      ),
      objection: objection("\"`(string | number)[]` is the same thing.\" Which value proves it isn't?", [
        "`[\"a\", 1]` fits `(string | number)[]` but not `string[] | number[]`",
        "`[\"a\", \"b\"]` fits `string[] | number[]` but not `(string | number)[]`",
        "`[]` fits only `string[] | number[]`",
      ]),
    },
  },

  "classes-and-decorators": {
    warmUp: {
      prompt: "What does this short class have after `new Lessons(repo)`?",
      code: `class Lessons {
  constructor(private readonly repo: Repo) {}
}`,
      options: [
        "A private `repo` property set to the argument",
        "Nothing. The parameter is gone after the constructor",
        "A public `repo` property",
        "A static `repo` shared by every instance",
      ],
      why: "An access modifier on a constructor parameter declares the property and assigns it. That's why Nest constructors can have empty bodies.",
      probe: probe(
        "Without `private readonly`, what would you write to keep `repo` for other methods?",
        ["Declare a field and set `this.repo = repo`", "Return `repo` from the constructor", "Nothing, parameters are kept"],
        "The modifier is a shorthand for that. So what exists afterwards?",
      ),
    },
    apply: {
      prompt: "Why does this still fail to compile?",
      code: `interface Guard {
  allow(role: string): boolean;
}
class AdminGuard implements Guard {
  allow(role) {
    return role === "admin";
  }
}`,
      options: [
        "`implements` only checks the class. It doesn't give `role` its type",
        "A class can't implement an interface, only extend it",
        "`allow` has to be marked `public`",
        "Interfaces are erased, so there is nothing to implement",
      ],
      why: "`implements` compares the finished class to the interface. It doesn't flow types into the method, so `role` is an implicit `any` and you must annotate it.",
      probe: probe(
        "Delete `implements Guard`. Does the type of `role` inside the class change?",
        ["No, it's still an implicit `any`", "Yes, it stops being a string", "Yes, it becomes `unknown`"],
        "It doesn't change, so what does `implements` really do?",
      ),
    },
    recall: {
      prompt: "Type the `tsconfig` option that lets TypeScript compile the decorator style NestJS uses, including `@Body()` on parameters.",
      answer: "experimentalDecorators",
      accept: ["experimentalDecorators: true", "\"experimentalDecorators\": true"],
      why: "The standard decorators don't support parameters. Nest relies on the older design, switched on with `experimentalDecorators`, plus `emitDecoratorMetadata` so it can read constructor types.",
      probe: probe(
        "The standard JavaScript decorators can't be put on parameters. Which version must Nest be using?",
        ["The older one TypeScript shipped before the standard", "A newer one than the standard", "Its own, with no compiler support"],
        "It's the older design. TypeScript named its flag after how it was first released: as an experiment.",
      ),
    },
    edge: {
      prompt: "In what order do these lines print?",
      code: `function tag(name: string) {
  console.log("make " + name);
  return (_target: unknown) => console.log("apply " + name);
}

@tag("A")
@tag("B")
class Demo {}`,
      options: [
        "make A, make B, apply B, apply A",
        "make A, apply A, make B, apply B",
        "make B, make A, apply A, apply B",
        "Nothing prints until `new Demo()`",
      ],
      why: "The factory expressions run top to bottom, then the decorators they return are applied bottom to top, like nested calls: `A(B(Demo))`. All of it happens when the class is defined.",
      probe: probe(
        "Read it as `a(b(Demo))`. Which function is called with `Demo` first?",
        ["`b`, the inner one", "`a`, the outer one", "Both at once"],
        "The inner one is applied first. The factories still have to be evaluated before that, in reading order.",
      ),
      objection: objection("\"So a decorator runs each time you create an instance.\" Does it?", [
        "No. It runs once, when the class is defined",
        "Yes, once per `new`",
        "Yes, but only on the first `new`, then it's cached",
      ]),
    },
  },

  async: {
    warmUp: {
      prompt: "What does `getXp()` return, before any `await`?",
      code: `async function getXp() {
  return 40;
}
const xp = getXp();`,
      options: ["`Promise<number>`", "`number`", "`Promise<undefined>`", "`void`"],
      why: "An `async` function always returns a promise, even when its body returns a plain value.",
      probe: probe(
        "Is `getXp().then(console.log)` valid?",
        ["Yes", "No, numbers have no `then`", "Only inside another async function"],
        "It is valid. What kind of value has a `then` method?",
      ),
    },
    apply: {
      prompt: "`save` rejects. What happens?",
      code: `async function submit() {
  try {
    save(); // returns a promise
    return "saved";
  } catch {
    return "failed";
  }
}`,
      options: [
        "It returns \"saved\" and the rejection is unhandled",
        "It returns \"failed\"",
        "It throws out of `submit`",
        "It doesn't compile, because `await` is missing",
      ],
      why: "Without `await`, `save()` hands back a promise and the `try` block finishes at once. The rejection comes later, when nothing is listening.",
      probe: probe(
        "At the moment `return \"saved\"` runs, has the promise from `save()` settled?",
        ["No, nothing waited for it", "Yes, calls finish in order", "Yes, `try` waits for promises"],
        "It's still pending. So when does it reject, compared to the `catch`?",
      ),
    },
    recall: {
      prompt: "Type the type of `error` here, in strict mode.",
      code: `try {
  await save();
} catch (error) {
  error;
}`,
      answer: "unknown",
      why: "JavaScript can throw anything, so strict mode won't assume it's an `Error`. Narrow it with `error instanceof Error` before reading `message`.",
      probe: probe(
        "Is `throw \"oops\"` legal JavaScript?",
        ["Yes, you can throw any value", "No, only `Error` objects", "Only in non-strict code"],
        "Anything can arrive there. Which type means \"could be anything, so check first\"?",
      ),
    },
    edge: {
      prompt: "Each call takes 1 second. Roughly how long do A and B take?",
      code: `// A
const a = await load(1);
const b = await load(2);

// B
const p = load(1);
const q = load(2);
const c = await p;
const d = await q;`,
      options: ["A: 2 seconds, B: 1 second", "Both 2 seconds", "Both 1 second", "A: 1 second, B: 2 seconds"],
      why: "The work starts when you call the function, not when you await it. B starts both before waiting. `Promise.all` does the same, and it also handles a rejection from either one straight away.",
      probe: probe(
        "In B, when does `load(2)` start?",
        ["Before anything is awaited", "After `await p`", "At `await q`"],
        "It starts early. When does `load(2)` start in A?",
      ),
      objection: objection("\"B is as good as `Promise.all`, then.\" What could go wrong with B?", [
        "If `q` rejects while you're waiting on `p`, nothing is handling it yet",
        "B still runs the two calls one after the other, so it takes twice as long",
        "B gives `c` and `d` the wrong types",
      ]),
    },
  },

  "modules-and-config": {
    warmUp: {
      prompt: "What is left of this line in the compiled JavaScript?",
      code: `import type { Lesson } from "./lesson";`,
      options: [
        "Nothing. The line is removed",
        "`import { Lesson } from \"./lesson\"`",
        "`import \"./lesson\"`, for side effects",
        "An empty `Lesson` object",
      ],
      why: "`import type` promises you only need the type, so the import is always erased and can't load the module by accident.",
      probe: probe(
        "Types don't exist at runtime. What would a running program do with an import that only brings in a type?",
        ["Nothing useful", "Validate values with it", "Create instances from it"],
        "It has no use for it. So what should the compiler emit?",
      ),
    },
    apply: {
      prompt: "The path alias `@/lib/api` type-checks, but plain Node can't find it when it runs the output. Why?",
      options: [
        "`paths` only tells TypeScript where to look. It doesn't rewrite imports",
        "`paths` only applies to `.d.ts` files, and this import points at real code",
        "The alias has to start with `~` in Node",
        "Node ignores imports that `tsc` has checked",
      ],
      why: "`tsc` leaves the import text as you wrote it. Something at runtime has to understand the alias too. Next.js's bundler does, plain Node doesn't.",
      probe: probe(
        "After `tsc` compiles the file, what does the import line in the output say?",
        ["`@/lib/api`, unchanged", "The real relative path", "Nothing, it's removed"],
        "It's unchanged. Who has to resolve it now?",
      ),
    },
    recall: {
      prompt: "`names` is `string[]`. Type the type of `names[5]` when `noUncheckedIndexedAccess` is on.",
      answer: "string | undefined",
      why: "The index might be past the end. By default TypeScript pretends it never is, and this flag makes it honest.",
      probe: probe(
        "What does `[\"Ada\"][5]` give you at runtime?",
        ["`undefined`", "A thrown error", "An empty string"],
        "The flag makes the type admit that.",
      ),
    },
    edge: {
      prompt: "You write this in a `.d.ts` file and use it, but never define the value anywhere. What happens?",
      code: `declare const APP_VERSION: string;`,
      options: [
        "It compiles, then throws a ReferenceError when it runs",
        "It fails to compile, because the value is missing",
        "It compiles, and `APP_VERSION` is `undefined`",
        "It compiles, and `APP_VERSION` is an empty string",
      ],
      why: "`declare` is a promise that something else provides the value. The compiler believes you and emits nothing, so a false promise only fails at runtime.",
      probe: probe(
        "What JavaScript does `declare const APP_VERSION: string;` produce?",
        ["None", "`const APP_VERSION = undefined`", "`const APP_VERSION = \"\"`"],
        "None at all. What does JavaScript do with a name nobody defined?",
      ),
      objection: objection("\"A `.d.ts` file is checked against the real code, so this can't happen.\" Is it?", [
        "No. A declaration is taken on trust",
        "Yes, whenever `strict` is on",
        "Yes, but only for packages installed in `node_modules`",
      ]),
    },
  },
};
