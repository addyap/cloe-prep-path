import { beforeEach, describe, expect, test } from "bun:test";
import {
  AI_LIMIT,
  AI_WINDOW_MS,
  allowAiRequest,
  findAiTask,
  resetAiLimits,
  visitorId,
} from "../src/lib/ai-guard.server";
import questions from "../src/data/questions.json";

const bank = questions as unknown as { id: string; skill: string; prompt_text: string }[];
const writing = bank.find((q) => q.skill === "writing")!;
const speaking = bank.find((q) => q.skill === "speaking")!;
const reading = bank.find((q) => q.skill === "reading")!;

describe("AI task lookup", () => {
  test("finds writing and speaking tasks by id, with the bank's own text", () => {
    expect(findAiTask(writing.id, "writing")?.prompt_text).toBe(writing.prompt_text);
    expect(findAiTask(speaking.id, "speaking")?.prompt_text).toBe(speaking.prompt_text);
  });

  test("refuses unknown ids, other skills and the wrong endpoint", () => {
    expect(findAiTask("00000000-0000-4000-8000-000000000000", "writing")).toBeNull();
    expect(findAiTask(reading.id, "writing")).toBeNull();
    expect(findAiTask(writing.id, "speaking")).toBeNull();
    expect(findAiTask("", "speaking")).toBeNull();
  });
});

describe("AI rate limit", () => {
  beforeEach(resetAiLimits);

  test("allows the limit, then refuses until the window passes", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < AI_LIMIT; i++) expect(allowAiRequest("1.2.3.4", t0 + i)).toBe(true);
    expect(allowAiRequest("1.2.3.4", t0 + AI_LIMIT)).toBe(false);
    expect(allowAiRequest("5.6.7.8", t0 + AI_LIMIT)).toBe(true);
    expect(allowAiRequest("1.2.3.4", t0 + AI_WINDOW_MS + 1)).toBe(true);
  });

  test("identifies the visitor from the platform headers", () => {
    expect(visitorId(new Headers({ "x-real-ip": "9.9.9.9", "x-forwarded-for": "1.1.1.1" }))).toBe(
      "9.9.9.9",
    );
    expect(visitorId(new Headers({ "x-forwarded-for": "1.1.1.1, 10.0.0.1" }))).toBe("1.1.1.1");
    expect(visitorId(new Headers())).toBe("unknown");
  });
});
