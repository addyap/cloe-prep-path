import { afterAll, beforeAll, describe, expect, setSystemTime, test } from "bun:test";
import { computeActivity, computeStreak, todayMinutes } from "../src/lib/progress-stats";

// CLOE learners are in France (UTC+1/+2). Activity is keyed by UTC date, so the
// streak must count today's practice whatever the browser's time zone.
const previousTz = process.env.TZ;

describe("streak in a time zone east of UTC", () => {
  beforeAll(() => {
    process.env.TZ = "Europe/Paris";
    setSystemTime(new Date("2026-12-07T10:00:00Z"));
  });
  afterAll(() => {
    setSystemTime();
    process.env.TZ = previousTz;
  });

  const attempt = (created_at: string) => ({ created_at, cefr_level: "B2", is_correct: true });

  test("an attempt today starts a one-day streak", () => {
    const activity = computeActivity([], [attempt("2026-12-07T09:30:00Z")]);
    expect(computeStreak(activity)).toBe(1);
    expect(todayMinutes(activity)).toBe(1);
  });

  test("consecutive days ending yesterday still count", () => {
    const activity = computeActivity(
      [],
      [attempt("2026-12-06T09:00:00Z"), attempt("2026-12-05T09:00:00Z")],
    );
    expect(computeStreak(activity)).toBe(2);
  });

  test("a gap ends the streak", () => {
    const activity = computeActivity(
      [],
      [attempt("2026-12-07T09:00:00Z"), attempt("2026-12-05T09:00:00Z")],
    );
    expect(computeStreak(activity)).toBe(1);
  });
});
