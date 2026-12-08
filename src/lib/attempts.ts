/**
 * Saving writing and speaking attempts. They are marked in the browser by the
 * automatic checks (see auto-feedback.ts) and kept there, like every other
 * attempt. The attempt's level is the task's level: no level is estimated.
 */
import { db } from "@/lib/local-db";
import type { Json } from "@/lib/db-types";
import type { Marked } from "@/lib/auto-feedback";

async function save(
  skill: "writing" | "speaking",
  questionId: string,
  answer: string,
  marked: Marked,
  extra: Record<string, unknown> = {},
): Promise<string | null> {
  const { data: u } = await db.auth.getUser();
  if (!u.user) return null;
  const { data } = await db
    .from("attempts")
    .insert({
      user_id: u.user.id,
      question_id: questionId,
      skill,
      cefr_level: marked.feedback.level,
      user_answer: answer,
      is_correct: null,
      score: marked.overall / 100,
      feedback: { ...marked.feedback, ...extra } as unknown as Json,
    })
    .select("id")
    .single();
  return data?.id ?? null;
}

export function saveWritingAttempt(questionId: string, text: string, marked: Marked) {
  return save("writing", questionId, text, marked);
}

export function saveSpeakingAttempt(
  questionId: string,
  marked: Marked & { transcript: string },
  phase: string,
) {
  return save("speaking", questionId, marked.transcript, marked, { phase });
}
