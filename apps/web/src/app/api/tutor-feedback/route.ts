import { giveFeedback, isFeedbackEnabled } from "@/lib/tutor-feedback";

const readConfig = () => ({ apiKey: process.env.GROQ_API_KEY, passcode: process.env.TUTOR_AI_PASSCODE && encodeURIComponent(process.env.TUTOR_AI_PASSCODE) });

export const dynamic = "force-dynamic";

/** Whether to offer AI feedback at all. */
export function GET() {
  return Response.json({ enabled: isFeedbackEnabled(readConfig()) });
}

export async function POST(request: Request) {
  const payload: unknown = await request.json().catch(() => null);
  const result = await giveFeedback(payload, request.headers.get("x-tutor-passcode") ?? "", readConfig());
  return Response.json(result.body, { status: result.status });
}
