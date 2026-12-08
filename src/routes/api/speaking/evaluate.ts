import { createFileRoute } from "@tanstack/react-router";
import { generateText, Output } from "ai";
import { z } from "zod";
import { createOpenAiProvider } from "@/lib/ai-gateway.server";
import { allowAiRequest, findAiTask, RATE_LIMIT_MESSAGE, visitorId } from "@/lib/ai-guard.server";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const PHASES = ["interview", "role_play", "discussion"] as const;
// The longest answer is 150 seconds: under 5 MB even as 256 kbit/s AAC.
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

const FeedbackSchema = z.object({
  estimated_level: z.enum(LEVELS),
  scores: z.object({
    fluency: z.number().int().min(0).max(5),
    range: z.number().int().min(0).max(5),
    accuracy: z.number().int().min(0).max(5),
    interaction: z.number().int().min(0).max(5),
  }),
  comments: z.object({
    fluency: z.string(),
    range: z.string(),
    accuracy: z.string(),
    interaction: z.string(),
  }),
  tips: z.array(z.string()).min(2).max(4),
  summary: z.string(),
});

type Feedback = z.infer<typeof FeedbackSchema>;

function extFromMime(mime: string): string {
  const m = mime.split(";")[0].trim();
  return (
    (
      {
        "audio/webm": "webm",
        "audio/mp4": "mp4",
        "audio/mpeg": "mp3",
        "audio/wav": "wav",
        "audio/x-wav": "wav",
        "audio/ogg": "ogg",
        "audio/aac": "aac",
      } as Record<string, string>
    )[m] ?? "webm"
  );
}

async function transcribe(audio: Blob, openaiKey: string): Promise<string> {
  const form = new FormData();
  form.append("model", "gpt-4o-mini-transcribe");
  form.append("file", audio, `recording.${extFromMime(audio.type || "audio/webm")}`);
  form.append("language", "en");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openaiKey}`,
    },
    body: form,
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Transcription failed (${res.status}): ${t.slice(0, 300)}`);
  }
  const json = (await res.json()) as { text?: string };
  return json.text ?? "";
}

async function evaluate(params: {
  prompt_text: string;
  target_level: (typeof LEVELS)[number];
  phase: (typeof PHASES)[number];
  transcript: string;
  openaiKey: string;
}): Promise<Feedback> {
  const gateway = createOpenAiProvider(params.openaiKey);
  const model = gateway("gpt-4o-mini");

  const phaseLabel: Record<(typeof PHASES)[number], string> = {
    interview: "Phase 1 — Interview about candidate's background",
    role_play: "Phase 2 — Professional role-play scenario",
    discussion: "Phase 3 — Thematic discussion / opinion",
  };

  const system = `You are an experienced CLOE / CEFR English oral examiner.
You assess short spoken responses transcribed from audio.
You account for spoken-language features (false starts, fillers, contractions) and
do not penalise transcription artefacts. Always reply in English.`;

  const userPrompt = `${phaseLabel[params.phase]} (target level ${params.target_level}).

PROMPT GIVEN TO CANDIDATE:
"""
${params.prompt_text}
"""

CANDIDATE'S TRANSCRIBED RESPONSE:
"""
${params.transcript || "(no speech detected)"}
"""

Return:
- estimated_level: the CEFR level this response actually demonstrates (A1–C2).
- scores (0–5 integers each):
    * fluency — pace, hesitation, length, coherence of delivery.
    * range — vocabulary and grammatical variety appropriate to the task.
    * accuracy — grammatical and lexical correctness.
    * interaction — how well they addressed the prompt / role.
- comments: one short sentence per criterion (<= 25 words) citing evidence.
- tips: 2–4 concrete, prioritised improvements.
- summary: one encouraging sentence (<= 25 words).`;

  const result = await generateText({
    model,
    system,
    prompt: userPrompt,
    output: Output.object({ schema: FeedbackSchema }),
  });
  return result.experimental_output as Feedback;
}

export const Route = createFileRoute("/api/speaking/evaluate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const length = Number(request.headers.get("content-length") ?? 0);
          if (length > MAX_AUDIO_BYTES + 64 * 1024) {
            return new Response(JSON.stringify({ error: "Recording too large (max 8 MB)." }), {
              status: 413,
              headers: { "Content-Type": "application/json" },
            });
          }

          const form = await request.formData();
          const audio = form.get("audio");
          // The prompt comes from the question bank by id, never from the request.
          const task = findAiTask(String(form.get("question_id") ?? ""), "speaking");
          const target_level = String(form.get("target_level") ?? "B1") as (typeof LEVELS)[number];
          const phase = String(form.get("phase") ?? "interview") as (typeof PHASES)[number];

          if (!(audio instanceof Blob) || audio.size < 512) {
            return new Response(JSON.stringify({ error: "Recording too short or empty." }), {
              status: 400,
              headers: { "Content-Type": "application/json" },
            });
          }
          if (audio.size > MAX_AUDIO_BYTES) {
            return new Response(JSON.stringify({ error: "Recording too large (max 8 MB)." }), {
              status: 413,
              headers: { "Content-Type": "application/json" },
            });
          }
          if (!LEVELS.includes(target_level) || !PHASES.includes(phase)) {
            return new Response(JSON.stringify({ error: "Invalid level or phase." }), {
              status: 400,
              headers: { "Content-Type": "application/json" },
            });
          }
          if (!task) {
            return new Response(JSON.stringify({ error: "Unknown speaking task." }), {
              status: 400,
              headers: { "Content-Type": "application/json" },
            });
          }
          if (!allowAiRequest(visitorId(request.headers))) {
            return new Response(JSON.stringify({ error: RATE_LIMIT_MESSAGE }), {
              status: 429,
              headers: { "Content-Type": "application/json", "Retry-After": "600" },
            });
          }

          const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
          if (!OPENAI_API_KEY) {
            return new Response(JSON.stringify({ error: "Missing OPENAI_API_KEY" }), {
              status: 500,
              headers: { "Content-Type": "application/json" },
            });
          }

          const transcript = await transcribe(audio, OPENAI_API_KEY);
          const feedback = await evaluate({
            prompt_text: task.prompt_text,
            target_level,
            phase,
            transcript,
            openaiKey: OPENAI_API_KEY,
          });

          const overall = Math.round(
            ((feedback.scores.fluency +
              feedback.scores.range +
              feedback.scores.accuracy +
              feedback.scores.interaction) /
              20) *
              100,
          );

          // The learner's browser saves the attempt (src/lib/attempts.ts).
          return Response.json({ transcript, feedback, overall });
        } catch (e: unknown) {
          const err = e as { message?: string; statusCode?: number };
          const status = err.statusCode === 429 ? 429 : err.statusCode === 402 ? 402 : 500;
          return new Response(
            JSON.stringify({ error: err.message ?? "Speaking evaluation failed" }),
            { status, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
