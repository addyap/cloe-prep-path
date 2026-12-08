import { describe, expect, test } from "bun:test";
import {
  checkSpeaking,
  checkWriting,
  parseWordRange,
  scoreChecks,
  taskKeywords,
} from "../src/lib/auto-feedback";

const emailTask = {
  cefr_level: "A1" as const,
  prompt_text:
    "Confirm a meeting time\n\nYour manager, Mr. Diallo, asked you to meet on Thursday. Write a short email to confirm the day and time (10:00) and say where (his office). (30–50 words)",
};

const status = (m: ReturnType<typeof checkWriting>, id: string) =>
  m.feedback.checks.find((c) => c.id === id)?.status;

describe("writing checks", () => {
  test("reads the word range from the prompt", () => {
    expect(parseWordRange(emailTask.prompt_text)).toEqual([30, 50]);
    expect(parseWordRange("No range here")).toBeNull();
  });

  test("task keywords skip instruction words", () => {
    const keys = taskKeywords(emailTask.prompt_text);
    expect(keys).toContain("meeting");
    expect(keys).toContain("thursday");
    expect(keys).not.toContain("write");
    expect(keys).not.toContain("words");
  });

  test("a good short email passes most checks", () => {
    const text = `Dear Mr. Diallo,

Thank you for your message. I confirm our meeting on Thursday at 10:00 in your office. I will bring the report and the time sheet. See you then.

Best regards,
Claire`;
    const m = checkWriting(text, emailTask);
    expect(status(m, "length")).toBe("pass");
    expect(status(m, "format")).toBe("pass");
    expect(status(m, "task")).toBe("pass");
    expect(status(m, "errors")).toBe("pass");
    expect(m.overall).toBeGreaterThanOrEqual(75);
    expect(m.feedback.level).toBe("A1");
    expect(m.feedback.kind).toBe("auto");
  });

  test("a too-short answer without greeting fails length and layout", () => {
    const m = checkWriting("ok thursday is fine", emailTask);
    expect(status(m, "length")).toBe("fail");
    expect(status(m, "format")).toBe("fail");
    expect(m.overall).toBeLessThan(50);
    expect(m.feedback.tips.length).toBeGreaterThan(0);
  });

  test("finds common French-speaker mistakes", () => {
    const m = checkWriting(
      "Dear team, I am agree with the plan. Can you explain me the informations since three years? Thanks",
      emailTask,
    );
    const errors = m.feedback.checks.find((c) => c.id === "errors")!;
    expect(errors.status).toBe("fail");
    expect(errors.detail).toContain("information (no -s)");
    expect(errors.detail).toContain("explain to me");
    expect(errors.detail).toContain("for + a length of time");
  });

  test("flags informal tone in a formal B2 task", () => {
    const m = checkWriting("Hi, yeah the stuff is ok. I'm gonna send it. Thanks", {
      cefr_level: "B2",
      prompt_text: "Write an email to a client about a late delivery. (120–180 words)",
    });
    expect(status(m, "register")).toBe("fail");
  });
});

describe("speaking checks", () => {
  const task = {
    cefr_level: "B1" as const,
    prompt_text:
      "A client is expecting a delivery today, but it will now arrive two days late. Call the client to explain the delay and suggest what you can do to help.",
  };

  test("a fluent answer of a good length scores well", () => {
    const transcript =
      "Hello, this is Claire from the logistics team. I'm calling about your delivery. Unfortunately it will arrive two days late because our supplier had a problem. I'm really sorry for the delay. However, I can offer you free express shipping on your next order, and I will call you as soon as the truck leaves. For example, if you need some items today, we can send a few by courier. Is that okay for you? Thank you for your patience.";
    const m = checkSpeaking(transcript, task, { spoken: 40, target: 120 });
    const s = (id: string) => m.feedback.checks.find((c) => c.id === id)?.status;
    expect(s("pace")).toBe("pass");
    expect(s("task")).toBe("pass");
    expect(s("fillers")).toBe("pass");
    expect(s("time")).toBe("warn");
  });

  test("an empty recording fails and says why", () => {
    const m = checkSpeaking("", task, { spoken: 3, target: 120 });
    expect(m.feedback.checks.map((c) => c.id)).toEqual(["time", "heard"]);
    expect(m.overall).toBe(0);
  });

  test("hesitations are counted", () => {
    const m = checkSpeaking(
      "um so uh the delivery um is uh late and um I uh think um we can uh help you know",
      task,
      { spoken: 20, target: 120 },
    );
    expect(m.feedback.checks.find((c) => c.id === "fillers")?.status).toBe("fail");
  });
});

test("score weights length, task and time double; a warning counts half", () => {
  expect(
    scoreChecks([
      { id: "length", label: "", status: "pass", detail: "" },
      { id: "linking", label: "", status: "warn", detail: "" },
      { id: "errors", label: "", status: "fail", detail: "" },
    ]),
  ).toBe(63); // (2 + 0.5 + 0) / 4
});

describe("email layout does not count as sentences", () => {
  test("greeting, closing, signature and Mr. are not sentence problems", () => {
    const m = checkWriting(
      "Dear Mr. Diallo,\n\nThank you for your message. I confirm our meeting on Thursday at 10:00 in your office, and I will bring the report.\n\nBest regards,\nClaire",
      emailTask,
    );
    const s = m.feedback.checks.find((c) => c.id === "sentences")!;
    expect(s.status).toBe("pass");
    expect(s.detail).toStartWith("2 sentences");
  });

  test("vocabulary range is fair to short texts", () => {
    const m = checkWriting(
      "Dear Sam, thank you for the invitation. I confirm the meeting on Thursday at ten in your office. I will bring the sales figures and our new budget plan. See you there. Best regards, Claire",
      emailTask,
    );
    expect(m.feedback.checks.find((c) => c.id === "variety")?.status).toBe("pass");
  });
});
