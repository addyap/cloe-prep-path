/**
 * Guards for the two endpoints that call OpenAI (writing feedback and
 * speaking evaluation). There are no accounts, so anyone can call them; these
 * checks stop them being used as a free, unlimited OpenAI proxy:
 *
 * - The task text comes from the site's own question bank, looked up by id,
 *   never from the request. A caller can only get one of our tasks marked.
 * - Each visitor (by IP) gets a limited number of evaluations per window.
 *
 * The limit is kept in memory, so it is per server instance: a determined
 * caller spread over many instances gets more. A Vercel Firewall rate-limit
 * rule and a spend cap on the OpenAI project are the hard limits.
 */
import questions from "@/data/questions.json";

export type AiTask = {
  id: string;
  skill: "writing" | "speaking";
  cefr_level: string;
  prompt_text: string;
};

let tasks: Map<string, AiTask> | null = null;

/** The writing or speaking task with this id, or null if there is none. */
export function findAiTask(id: string, skill: AiTask["skill"]): AiTask | null {
  tasks ??= new Map(
    (questions as unknown as AiTask[])
      .filter((q) => (q.skill === "writing" || q.skill === "speaking") && q.prompt_text)
      .map((q) => [q.id, q]),
  );
  const task = tasks.get(id);
  return task && task.skill === skill ? task : null;
}

/** Evaluations allowed per visitor in each window. A learner doing a full
 *  mock exam and some practice stays well under it. */
export const AI_LIMIT = 20;
export const AI_WINDOW_MS = 10 * 60 * 1000;
const MAX_TRACKED = 10_000;

const hits = new Map<string, number[]>();

/** Records one evaluation for `visitor` and says whether it is allowed. */
export function allowAiRequest(visitor: string, now = Date.now()): boolean {
  const since = now - AI_WINDOW_MS;
  const recent = (hits.get(visitor) ?? []).filter((t) => t > since);
  if (recent.length >= AI_LIMIT) {
    hits.set(visitor, recent);
    return false;
  }
  recent.push(now);
  hits.set(visitor, recent);
  if (hits.size > MAX_TRACKED) {
    for (const [key, times] of hits) {
      if (!times.some((t) => t > since)) hits.delete(key);
    }
    // Still too many visitors: drop the oldest entries.
    for (const key of hits.keys()) {
      if (hits.size <= MAX_TRACKED) break;
      hits.delete(key);
    }
  }
  return true;
}

/** Forget every visitor (tests only). */
export function resetAiLimits() {
  hits.clear();
}

/** The caller's IP. On Vercel both headers are set by the platform. */
export function visitorId(headers: Headers): string {
  return (
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export const RATE_LIMIT_MESSAGE =
  "Too many evaluations in a short time. Please wait a few minutes and try again.";
