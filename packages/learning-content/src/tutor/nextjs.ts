import { type ChapterQuestions, objection, probe } from "./build.ts";

export const nextjsTutor: Record<string, ChapterQuestions> = {
  "app-router": {
    warmUp: {
      prompt: "You create `app/reports/chart.tsx` and nothing else in that folder. What does `/reports` show?",
      options: [
        "A 404. The folder has no `page.tsx`",
        "The chart, because it's the only file",
        "An empty page inside the root layout",
        "A build error about an unknown file",
      ],
      why: "A folder defines a path segment, but only a `page.tsx` makes it reachable. That lets you keep components next to the routes that use them.",
      probe: probe(
        "Suppose every file in `app/` became a page. What would happen to helpers you keep beside a route?",
        ["They'd all get public URLs", "Nothing", "They'd be merged into the layout"],
        "That would be a mess, so Next needs one special filename. Does this folder have it?",
      ),
    },
    apply: {
      prompt: "This page breaks when you add `onClick`. What's the smallest good fix?",
      code: `// app/lessons/page.tsx
export default async function Page() {
  const lessons = await db.lesson.findMany();
  return <button onClick={() => alert("hi")}>{lessons.length}</button>;
}`,
      options: [
        "Move the button into its own `\"use client\"` component",
        "Add `\"use client\"` to the top of the page",
        "Wrap the button in `<Suspense>`",
        "Change `onClick` to `onclick`",
      ],
      why: "Only the button needs the browser. Marking the whole page would drag the database query to the client, where it can't run. Keep the client boundary as low as you can.",
      probe: probe(
        "If the whole page became a client component, where would `db.lesson.findMany()` have to run?",
        ["In the browser, where it can't", "Still on the server", "In both places"],
        "That breaks the query. Which part of the page really needs the browser?",
      ),
    },
    recall: {
      prompt: "Type the folder name, with its brackets, that captures `react` from `/courses/react` into `params.slug`.",
      answer: "[slug]",
      accept: ["app/courses/[slug]", "courses/[slug]"],
      why: "Square brackets make a segment dynamic, and the name inside becomes the key in `params`.",
      probe: probe(
        "The value has to arrive as `params.slug`. Where can Next learn the name `slug`?",
        ["From the folder's name", "From the page's title", "From the component's name"],
        "From the folder's name. Now add what marks it as dynamic.",
      ),
    },
    edge: {
      prompt: "`Tabs` is a client component and `Lessons` is an async server component. Does this work?",
      code: `// app/page.tsx (server)
<Tabs>
  <Lessons />
</Tabs>`,
      options: [
        "Yes. `Lessons` renders on the server and `Tabs` receives the result as `children`",
        "No. Everything nested inside a client component's JSX becomes client code",
        "No. Client components can only take `children` that are client components too",
        "Yes, but `Lessons` runs again in the browser",
      ],
      why: "`\"use client\"` spreads through imports, not through nesting in JSX. `Tabs` never imports `Lessons`. It gets already-rendered output passed in.",
      probe: probe(
        "Which file imports `Lessons` here?",
        ["The server page", "`Tabs`", "The browser"],
        "The server page does. So does `Tabs` ever see the code for `Lessons`?",
      ),
      objection: objection("\"Then `Tabs` could just import `Lessons` itself.\" What would change?", [
        "`Lessons` would become client code and lose its server access",
        "Nothing. Importing it and passing it as `children` are equivalent",
        "`Lessons` would be cached",
      ]),
    },
  },

  "layouts-and-special-files": {
    warmUp: {
      prompt: "You type in a search box that lives in `dashboard/layout.tsx`, then click from `/dashboard/a` to `/dashboard/b`. What happens to the text?",
      options: [
        "It stays. The shared layout isn't remounted",
        "It's cleared. Each page load starts fresh",
        "It stays, because Next saves it to the URL",
        "It's cleared, unless the box is a server component",
      ],
      why: "Moving between pages under the same layout swaps only the page. The layout stays mounted, so its state survives.",
      probe: probe(
        "Going from `a` to `b`, which parts of the screen are different?",
        ["Only the page inside the layout", "The layout and the page", "Only the URL"],
        "Only the page. Would React have any reason to throw the layout away?",
      ),
    },
    apply: {
      prompt: "`dashboard/layout.tsx` throws while rendering. Does `dashboard/error.tsx` catch it?",
      options: [
        "No. The error file in the parent segment does",
        "Yes. It covers every file in the `dashboard` folder",
        "Yes, but only in production",
        "No. Layout errors can't be caught",
      ],
      why: "Within a segment the layout wraps the error boundary, so the boundary sits inside the thing that failed. The next boundary up catches it. For the root layout that's `global-error.tsx`.",
      probe: probe(
        "A boundary can only catch errors from things rendered inside it. In one segment, which is on the outside: the layout or the error boundary?",
        ["The layout", "The error boundary", "They're side by side"],
        "The layout is outside. So is it something this boundary can catch?",
      ),
    },
    recall: {
      prompt: "Type the name of the special file that shows a fallback while a page in the same folder is still loading.",
      answer: "loading.tsx",
      accept: ["loading", "loading.js", "loading.jsx"],
      why: "Next wraps the page in a `<Suspense>` boundary and uses `loading.tsx` as its fallback.",
      probe: probe(
        "Special files are named after the state they're shown in, like `error` and `not-found`. What state is a page in while it waits for data?",
        ["Loading", "Pending navigation", "Hydrating"],
        "Add the extension used for components.",
      ),
    },
    edge: {
      prompt: "A sign-up form gets an email that's already taken. Should you `throw` so that `error.tsx` shows?",
      options: [
        "No. Return the problem as a value and show it by the field",
        "Yes. That's what `error.tsx` is for",
        "Yes, but call `retry()` straight away so the form comes back",
        "No. Call `notFound()` instead",
      ],
      why: "`error.tsx` is for things you didn't expect, and it replaces the whole segment, form included. An expected outcome belongs in the UI the user is already looking at.",
      probe: probe(
        "When `error.tsx` takes over the segment, what happens to the half-filled form?",
        ["It's replaced by the error screen", "It stays, with a banner on top", "It's submitted again"],
        "The form is gone. Is that what someone with a typo in their email needs?",
      ),
      objection: objection("\"In production the error message would still reach the user through `error.message`.\" Would it?", [
        "Not reliably. Server errors are replaced with a generic message and a `digest`",
        "Yes, word for word",
        "Yes, as long as the error is thrown while a server component renders",
      ]),
    },
  },

  "data-fetching": {
    warmUp: {
      prompt: "In a server component, how does data from your own database usually get to the page?",
      options: [
        "Query it directly in the async component",
        "`useEffect` calls your own `/api` route",
        "The browser queries the database",
        "It's passed in through `localStorage`",
      ],
      why: "The component already runs on the server, so it can await the query. Going through your own HTTP endpoint adds a needless round trip.",
      probe: probe(
        "Where is the code running when a server component renders?",
        ["On the server", "In the browser", "In a web worker"],
        "It's on the server already. What stands between it and the database?",
      ),
    },
    apply: {
      prompt: "Neither query needs the other. Why is this page slower than it has to be?",
      code: `const user = await getUser(id);
const lessons = await getLessons();`,
      options: [
        "The second query doesn't start until the first finishes",
        "Two awaits in one component block the event loop",
        "Each await sends a separate response to the browser",
        "Server components can only stream one await",
      ],
      why: "That's a request waterfall. Start both and await them together: `await Promise.all([getUser(id), getLessons()])`.",
      probe: probe(
        "If `getUser` takes 2 seconds, when is `getLessons()` called?",
        ["After 2 seconds", "Immediately", "When the page is sent"],
        "It waits 2 seconds. Did it need the user to start?",
      ),
    },
    recall: {
      prompt: "Type the React component you wrap around a slow server component so the rest of the page is sent first.",
      answer: "Suspense",
      accept: ["<Suspense>", "<Suspense />", "React.Suspense"],
      why: "`<Suspense fallback={...}>` marks where React may wait. Everything outside it is sent straight away and the slow part streams in.",
      probe: probe(
        "What does that component need from you to show while the slow part isn't ready?",
        ["A `fallback`", "An `onLoad` handler", "A timeout"],
        "It takes a `fallback`. Which React component has that prop?",
      ),
    },
    edge: {
      prompt: "You added a boundary, but the whole page still waits for `getReport()`. Why?",
      code: `export default async function Page() {
  const report = await getReport();
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Report data={report} />
    </Suspense>
  );
}`,
      options: [
        "The await is in `Page`, outside the boundary",
        "`Report` has to be a client component",
        "`fallback` has to be a component, not JSX",
        "Suspense only works with `fetch`",
      ],
      why: "A boundary covers what suspends inside it. Here `Page` itself waits before it returns any JSX, so there's nothing to stream yet. Move the await into `Report`.",
      probe: probe(
        "When does `Page` reach its `return`?",
        ["After `getReport()` finishes", "Immediately", "When `Report` is ready to hydrate"],
        "So the `<Suspense>` element doesn't even exist until the data is there. Where should the waiting happen?",
      ),
      objection: objection("\"A `loading.tsx` would fix it without moving anything.\" Would it?", [
        "It would show a fallback, but for the whole page, not only the report",
        "No. `loading.tsx` ignores awaits in a page",
        "Yes, with exactly the same result as moving the await into `Report`",
      ]),
    },
  },

  caching: {
    warmUp: {
      prompt: "Cache Components is on, and `getLessons` has no `\"use cache\"`. What is cached?",
      options: [
        "Nothing. You opt in to caching",
        "Everything, for 15 minutes",
        "Every `fetch`, but not database calls",
        "The page, until the next deploy",
      ],
      why: "In this model nothing is cached unless you say so with `\"use cache\"`.",
      probe: probe(
        "The directive is spelled `\"use cache\"`. If caching were already on by default, what would the directive be for?",
        ["Nothing, it would be pointless", "Turning caching off", "Clearing the cache"],
        "So it must be switching something on. What does that say about code without it?",
      ),
    },
    apply: {
      prompt: "An editor fixes a typo in a public article through a server action. Readers may see the old text for a moment, but shouldn't have to wait. Which call fits?",
      options: [
        "`revalidateTag(\"article\", \"max\")`",
        "`updateTag(\"article\")`",
        "`cacheTag(\"article\", { expire: 0 })`",
        "`cacheLife(\"max\")`",
      ],
      why: "`revalidateTag` with a profile serves the old copy while the new one is generated. `updateTag` expires it at once, so the next visitor waits. That suits people who need to see their own change.",
      probe: probe(
        "Which matters more for these readers?",
        ["Never waiting", "Never seeing the old text", "Never using the cache"],
        "Not waiting. So do you want the entry expired, or marked stale?",
      ),
    },
    recall: {
      prompt: "A user edits their own profile in a server action and must see the change right away. Type the name of the function that expires the tag immediately.",
      answer: "updateTag",
      accept: ["updateTag()", "updateTag(tag)", "updateTag(\"profile\")"],
      why: "`updateTag` is for reading your own writes: the next request waits for fresh data. It only works in server actions.",
      probe: probe(
        "`revalidateTag(tag, \"max\")` would serve what to the user on the next request?",
        ["The old profile, while refreshing", "The new profile", "An error"],
        "Not good enough here. There's a sibling function that updates the tag instead.",
      ),
    },
    edge: {
      prompt: "`getCart` needs the signed-in user, so you write this. What happens?",
      code: `async function getCart() {
  "use cache";
  const userId = (await cookies()).get("uid")?.value;
  return db.cart.findUnique({ where: { userId } });
}`,
      options: [
        "It errors. Request data can't be read inside a cached function",
        "It works, with one cache entry per user",
        "It works, but every user gets the first user's cart",
        "It works, but is never cached",
      ],
      why: "A cached result can't depend on something the cache doesn't know about. Read the cookie outside and pass `userId` in, so it becomes part of the cache key.",
      probe: probe(
        "The cache key is built from the function and its arguments. What are the arguments here?",
        ["There are none", "The user id", "The cookies"],
        "None, so two users look identical to the cache. What must Next do about the cookie read?",
      ),
      objection: objection("\"Pass `userId` in as an argument, then. Now users can see each other's carts.\" Can they?", [
        "No. Each `userId` gets its own entry, because arguments are part of the key",
        "Yes. Arguments are ignored by the cache",
        "Yes, unless you also call `cacheTag` with a different tag for each user",
      ]),
    },
  },

  mutations: {
    warmUp: {
      prompt: "What runs when this form is submitted?",
      code: `async function save(formData: FormData) {
  "use server";
  await db.note.create({ data: { title: String(formData.get("title")) } });
}
<form action={save}>…</form>`,
      options: [
        "`save`, on the server, after a POST request",
        "`save`, in the browser",
        "A GET request with the title in the URL",
        "Nothing, until you add an `onSubmit`",
      ],
      why: "`\"use server\"` leaves the function on the server. The browser gets a reference to it and submits a POST.",
      probe: probe(
        "`save` talks to the database. Could that code safely be sent to the browser?",
        ["No", "Yes, it's minified", "Yes, if it's async"],
        "So the browser can't hold the function. How can it ask for it to be run?",
      ),
    },
    apply: {
      prompt: "The page hides the Delete button from everyone but admins. Is this action safe?",
      code: `"use server";
export async function deleteLesson(id: string) {
  await db.lesson.delete({ where: { id } });
}`,
      options: [
        "No. Anyone can call it directly with a POST",
        "Yes. Only admins can see the button",
        "Yes. Server code can't be reached from outside",
        "No, but only because `id` isn't validated",
      ],
      why: "An action is a public endpoint. Hiding a button changes the page, not who can send the request. Check the session and role inside the action.",
      probe: probe(
        "What actually travels over the network when an action is called?",
        ["An HTTP POST request", "A direct function call", "A database query"],
        "It's an HTTP request. Does sending one require seeing the button?",
      ),
    },
    recall: {
      prompt: "Type the React hook that gives a form its action's latest returned state and a pending flag.",
      answer: "useActionState",
      accept: ["useActionState()", "React.useActionState"],
      why: "`const [state, formAction, pending] = useActionState(action, initialState)`. Your action then receives the previous state as its first argument.",
      probe: probe(
        "The hook is named after the two things it connects. The form submits an action. What do you get back to render?",
        ["Its state", "Its FormData", "Its URL"],
        "Put `use`, the action and its state together.",
      ),
    },
    edge: {
      prompt: "This compiles and usually works. What can a caller send that breaks it?",
      code: `async function rename(formData: FormData) {
  "use server";
  const title = formData.get("title") as string;
  await db.lesson.update({ where: { id }, data: { title: title.trim() } });
}`,
      options: [
        "A file, or no `title` at all",
        "A title with spaces around it",
        "Nothing. `as string` converts it",
        "Nothing. The form has a `required` input",
      ],
      why: "`get` returns `string | File | null`. `as string` silences the compiler and changes nothing at runtime, so `null.trim()` throws. Check with `typeof title === \"string\"`.",
      probe: probe(
        "What does `as string` do while the program is running?",
        ["Nothing", "Converts the value to a string", "Throws if it isn't a string"],
        "Nothing at all. So what can `title` really be?",
      ),
      objection: objection("\"The input is `required`, so `title` is always there.\" Why isn't that enough?", [
        "`required` only applies in the browser's form, and requests can skip the form",
        "`required` is switched off when a form's action is a server function",
        "`required` allows empty strings",
      ]),
    },
  },

  "route-handlers-and-proxy": {
    warmUp: {
      prompt: "Your own form in your own app needs to save a note. What should it call?",
      options: [
        "A server action",
        "A route handler at `/api/notes`",
        "`proxy.ts`",
        "A webhook",
      ],
      why: "Server actions are for changes made from your own UI. Route handlers are for callers outside it: webhooks, mobile apps, other services.",
      probe: probe(
        "Who sends this request: your own React UI, or something outside your app?",
        ["Your own UI", "Another company's server", "The operating system"],
        "It's your own UI. Which tool skips writing an endpoint and a `fetch` by hand?",
      ),
    },
    apply: {
      prompt: "You add `proxy.ts` to redirect signed-out visitors, and your site's CSS stops loading. What's the likely cause?",
      options: [
        "There's no `matcher`, so it also redirects requests for static files",
        "`proxy.ts` can't be used in an app with CSS",
        "Redirects clear the browser's cache, so the stylesheet is thrown away",
        "It has to be exported as `middleware`",
      ],
      why: "Without a `matcher`, proxy runs on every request, `_next/static` included. Limit it to the paths you mean, or exclude static assets.",
      probe: probe(
        "A signed-out browser asks for `/_next/static/app.css`. What does your proxy do with it?",
        ["Redirects it to sign-in", "Lets it through automatically", "Never sees it"],
        "The CSS request gets a redirect too. What's missing that would narrow which paths it handles?",
      ),
    },
    recall: {
      prompt: "Type the name of the file that turns `app/api/health/` into an endpoint.",
      answer: "route.ts",
      accept: ["route", "route.js", "app/api/health/route.ts"],
      why: "Export functions named after HTTP methods, such as `GET`, from `route.ts`.",
      probe: probe(
        "`page.tsx` makes a folder a page. This one returns data, not JSX. What does that say about the extension?",
        ["`.ts`", "`.tsx`", "`.json`"],
        "`.ts` it is. The name is what the Next docs call this kind of handler.",
      ),
    },
    edge: {
      prompt: "`proxy.ts` checks that a session cookie exists for `/admin`. A server action used on that page moves to `/home`. What's the risk?",
      options: [
        "Its requests now go to `/home`, so the proxy check no longer covers it",
        "None. Proxy protects the action wherever it is",
        "None. Actions aren't sent over HTTP",
        "The action stops working, because it was registered under `/admin`",
      ],
      why: "An action is a POST to the route where it's used, so a matcher can silently stop covering it. Checking that a cookie exists also doesn't prove it's valid. Verify inside the action.",
      probe: probe(
        "Which URL does a server action's POST go to?",
        ["The route it's used on", "Always `/api`", "The file it's written in"],
        "It follows the route. What does the matcher for `/admin` say about `/home`?",
      ),
      objection: objection("\"Then add `/home` to the matcher and we're safe.\" Are you?", [
        "No. The next move breaks it again, so the check belongs inside the action",
        "Yes, as long as the cookie is httpOnly",
        "Yes. Once a matcher covers an action, it follows the action wherever it goes",
      ]),
    },
  },

  "auth-and-sessions": {
    warmUp: {
      prompt: "A signed-in student opens another student's private notes. Which check was missing?",
      options: ["Authorization", "Authentication", "Encryption", "Validation"],
      why: "We know who they are, so authentication worked. Nobody asked whether they're allowed to see these notes.",
      probe: probe(
        "Does the app know who this student is?",
        ["Yes, they're signed in", "No", "Only their email"],
        "It knows who they are. So which question did it forget to ask?",
      ),
    },
    apply: {
      prompt: "You check the session in `dashboard/layout.tsx` only. Why isn't that enough?",
      options: [
        "The layout may not re-run when moving between its pages",
        "Layouts can't read cookies, only pages and actions can",
        "Layouts run in the browser",
        "The check would run too often",
      ],
      why: "A layout persists across navigation, so its check may not repeat, and it says nothing about actions or route handlers. Check next to each read or write of private data.",
      probe: probe(
        "Moving from `/dashboard/a` to `/dashboard/b`, what does Next keep in place?",
        ["The shared layout", "The page", "Nothing"],
        "The layout is kept. What does that mean for code written in it?",
      ),
    },
    recall: {
      prompt: "Type the cookie attribute that stops JavaScript on the page from reading a session cookie.",
      answer: "httpOnly",
      accept: ["http-only", "HttpOnly", "httpOnly: true"],
      why: "An `httpOnly` cookie is sent with requests but never shows up in `document.cookie`, so an injected script can't steal it.",
      probe: probe(
        "If scripts can't read the cookie, how does it still reach the server?",
        ["The browser attaches it to HTTP requests", "The page copies it into a header", "It doesn't"],
        "It travels over HTTP only. That's nearly the attribute's name.",
      ),
    },
    edge: {
      prompt: "Your session cookie is `httpOnly`. An attacker still gets a script onto the page. What can that script do?",
      options: [
        "Make requests as the user, though it can't read the cookie",
        "Nothing. `httpOnly` blocks injected scripts",
        "Read the cookie, but not send it",
        "Copy the cookie to another computer",
      ],
      why: "The browser attaches the cookie to the script's requests too. `httpOnly` limits theft, not misuse while the page is open, so you still have to prevent injection.",
      probe: probe(
        "The injected script calls `fetch(\"/api/notes\")` on your own site. Does the browser attach the session cookie?",
        ["Yes", "No, it's httpOnly", "Only if the script can read it"],
        "It does. So what does the server think is happening?",
      ),
      objection: objection("\"Then `httpOnly` is no better than `localStorage`.\" What's still better?", [
        "The session can't be copied out and used later from somewhere else",
        "Requests made by scripts are blocked, so only links and forms can use it",
        "Cookies are encrypted by the browser",
      ]),
    },
  },

  "metadata-and-assets": {
    warmUp: {
      prompt: "Why does `<Image>` want a width and height, even though CSS can resize it?",
      options: [
        "To reserve the space, so the page doesn't jump when it loads",
        "To crop the file to that exact size",
        "Because browsers refuse to load images that don't have them",
        "To decide between PNG and JPEG",
      ],
      why: "The two numbers give the aspect ratio. The browser can leave the right gap before the file arrives, which avoids layout shift.",
      probe: probe(
        "Text sits below an image of unknown size. What happens to the text when the image arrives?",
        ["It jumps down", "Nothing", "It's hidden"],
        "It jumps. What would the browser need to know beforehand?",
      ),
    },
    apply: {
      prompt: "The title depends on the lesson being shown. What do you export from the page?",
      options: [
        "An async `generateMetadata` function",
        "A `metadata` object that uses `useParams()`",
        "A `<title>` inside `useEffect`",
        "A `head.tsx` file",
      ],
      why: "A static object can't wait for data. `generateMetadata` gets the same promise-based `params` as the page and can await the lesson.",
      probe: probe(
        "`export const metadata = {…}` is evaluated once, when the file loads. Does it know which lesson was requested?",
        ["No", "Yes, through the URL", "Yes, in production"],
        "It can't know. What can receive `params` and wait for data?",
      ),
    },
    recall: {
      prompt: "The root layout sets `title: { template: \"%s · SL\", default: \"SL\" }`. A page sets `title: \"Generics\"`. Type the final title.",
      answer: "Generics · SL",
      accept: ["Generics - SL", "Generics SL", "Generics . SL", "Generics • SL"],
      why: "The page's title replaces `%s`. `default` is used only by pages that set no title.",
      probe: probe(
        "What is `%s` in the template?",
        ["The place where the page's title goes", "A literal percent sign", "The site's name"],
        "Put the page's title there and keep the rest.",
      ),
    },
    edge: {
      prompt: "`generateMetadata` and the page both `await getLesson(slug)`, which queries the database directly. How many queries run?",
      options: [
        "Two, unless `getLesson` is wrapped in React's `cache()`",
        "One. Next always merges identical calls made during a render",
        "None. Metadata reuses the page's result",
        "One, because `slug` is the same",
      ],
      why: "Identical `fetch` calls are deduplicated for you within a render. A plain database function isn't, so wrap it in `cache()` to share the result for that request.",
      probe: probe(
        "The automatic deduplication applies to one particular function. Which?",
        ["`fetch`", "Any async function", "Any database client"],
        "Only `fetch`. Does this function use it?",
      ),
      objection: objection("\"React's `cache()` would show one user's lesson to another.\" Would it?", [
        "No. It only remembers results within a single request",
        "Yes, until the server restarts and clears it",
        "Yes, unless you add a tag",
      ]),
    },
  },

  deployment: {
    warmUp: {
      prompt: "Which of these may be named with the `NEXT_PUBLIC_` prefix?",
      options: [
        "The public URL of your API",
        "Your database password",
        "The key that signs session tokens",
        "A payment provider's secret key",
      ],
      why: "That prefix copies the value into JavaScript anyone can download. Use it only for things you'd print on the page.",
      probe: probe(
        "Who can read the JavaScript files your site sends to browsers?",
        ["Anyone who visits", "Only signed-in users", "Only your team"],
        "Anyone. Which one would you happily show them?",
      ),
    },
    apply: {
      prompt: "You set `output: \"export\"` and deploy to a plain file host. Which feature stops working?",
      options: [
        "Server actions",
        "Client components with `useState`",
        "Links between pages",
        "Fonts from `next/font`",
      ],
      why: "A static export is a folder of files with no server behind it. Anything that needs code to run per request is gone.",
      probe: probe(
        "After a static export, what program is running when a visitor arrives?",
        ["Only a file host", "A Node.js server", "A database"],
        "There's nothing to run your code. Which option needs that?",
      ),
    },
    recall: {
      prompt: "Type the value of `output` in `next.config.ts` that produces a minimal server folder, good for small Docker images.",
      answer: "standalone",
      accept: ["\"standalone\"", "output: \"standalone\""],
      why: "It copies only the files needed to run into `.next/standalone`. `public/` and `.next/static` are copied separately.",
      probe: probe(
        "The folder can run without the rest of the repo or its full `node_modules`. What do you call something that works alone?",
        ["Standalone", "Static", "Serverless"],
        "That's the value.",
      ),
    },
    edge: {
      prompt: "`NEXT_PUBLIC_API_URL` was wrong. You fix it in the host's dashboard and restart the server. Browsers still call the old URL. Why?",
      options: [
        "The old value was written into the JavaScript at build time",
        "Browsers keep environment variables until they expire",
        "The restart needs a few minutes to take effect",
        "`NEXT_PUBLIC_` variables can only be set in `.env`",
      ],
      why: "`next build` replaces `process.env.NEXT_PUBLIC_API_URL` with the literal text. Restarting serves the same files, so you have to rebuild.",
      probe: probe(
        "Browsers have no `process.env`. So what must the shipped file contain where your code said `process.env.NEXT_PUBLIC_API_URL`?",
        ["The value itself", "A request to the server", "The variable's name"],
        "The value itself. When was it put there?",
      ),
      objection: objection("\"So a server-only variable like `DATABASE_URL` needs a rebuild too.\" Does it?", [
        "No. Code that reads it on the server at runtime sees the new value after a restart",
        "Yes. Every variable is inlined",
        "Yes. `next build` inlines server variables too, so a restart serves the old one",
      ]),
    },
  },

  docker: {
    warmUp: {
      prompt: "You start three containers from one image and write a file inside the first. Which containers have the file?",
      options: ["Only the first", "All three", "The first, and any you start later", "None. Containers are read-only"],
      why: "The image is a read-only template. Each container adds its own thin writable layer, which disappears when the container is removed.",
      probe: probe(
        "Did writing the file change the image?",
        ["No, images are read-only", "Yes", "Only after a restart"],
        "The image is untouched, so where does the file live?",
      ),
    },
    apply: {
      prompt: "You change one line in a component, and the image reinstalls every dependency. What should change?",
      code: `COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build`,
      options: [
        "Copy `package.json` and the lockfile and install, then copy the rest",
        "Move `pnpm build` above `pnpm install`",
        "Remove `--frozen-lockfile`",
        "Put all three commands in a single `RUN`, so there is only one layer",
      ],
      why: "A changed layer invalidates every layer after it. Copy the files that rarely change first, so a code edit no longer touches the install step.",
      probe: probe(
        "Docker reuses a layer until its inputs change. Did your edit change the input of `COPY . .`?",
        ["Yes", "No, only one line changed", "No, components aren't copied"],
        "It did, and everything after it is rebuilt. How could install come before your component is copied?",
      ),
    },
    recall: {
      prompt: "In Compose, the API service is called `api` and listens on 4000. Type the URL a server component in the `web` container should call.",
      answer: "http://api:4000",
      accept: ["http://api:4000/", "api:4000"],
      why: "Services reach each other by service name on the private network. Inside `web`, `localhost` means the `web` container itself.",
      probe: probe(
        "Code inside the `web` container calls `localhost:4000`. Which container is it talking to?",
        ["Itself", "`api`", "Your laptop"],
        "Itself, and nothing listens there. What name does the private network know the API by?",
      ),
    },
    edge: {
      prompt: "During a deploy, some requests are cut off after about 10 seconds. The image ends like this. Why?",
      code: `CMD npm start`,
      options: [
        "Node may never get SIGTERM, so it's killed instead of shutting down",
        "`npm start` takes 10 seconds to boot",
        "Docker closes every request after 10 seconds",
        "`npm` limits how long a request may last while the app is stopping",
      ],
      why: "A shell and npm sit between Docker and Node and may not pass the signal on. After the grace period comes SIGKILL. Use `CMD [\"node\", \"server.js\"]`, so Node is PID 1 and gets the signal.",
      probe: probe(
        "Docker sends SIGTERM to one process only. Which one?",
        ["PID 1 in the container", "Every process", "Whichever is busiest"],
        "PID 1. With this `CMD`, is that Node?",
      ),
      objection: objection("\"With the exec form, in-flight requests are then safe automatically.\" Are they?", [
        "Only if the server handles SIGTERM by finishing them before it exits",
        "Yes. Docker waits as long as the open requests need before stopping",
        "No. SIGTERM can't be handled in Node",
      ]),
    },
  },
};
