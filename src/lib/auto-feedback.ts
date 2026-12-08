/**
 * Automatic feedback for writing and speaking answers.
 *
 * Everything here runs in the learner's browser, with no online service and
 * no cost. These are rule-based checks (length, task coverage, linking words,
 * common mistakes made by French speakers...), not an examiner's mark, and
 * they do not estimate a CEFR level: the level shown is the task's level.
 */

export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type CheckStatus = "pass" | "warn" | "fail";

export interface Check {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  /** What to do about it, shown when the check is not a pass. */
  tip?: string;
}

export interface AutoFeedback {
  kind: "auto";
  /** The task's level. No level is estimated from the answer. */
  level: Level;
  checks: Check[];
  tips: string[];
  summary: string;
  stats: Record<string, number>;
}

export interface Marked {
  feedback: AutoFeedback;
  /** Share of the checks passed, 0–100 (a warning counts half). */
  overall: number;
}

// ---------------------------------------------------------------- text tools

const STOPWORDS = new Set(
  `a about above after again against all am an and any are as at be because been before being below
  between both but by can could did do does doing down during each few for from further had has have
  having he her here hers herself him himself his how i if in into is it its itself just me more most my
  myself no nor not now of off on once only or other our ours ourselves out over own same she should so
  some such than that the their theirs them themselves then there these they this those through to too
  under until up very was we were what when where which while who whom why will with would you your
  yours yourself yourselves also get got will shall may might must let us one two three`
    .split(/\s+/)
    .filter(Boolean),
);

/** Words that say what to do rather than what to write about. */
const TASK_WORDS = new Set(
  `write short email reply message letter answer response words include explain describe mention
  should would about which their your these those there where could think other using give tell
  please make sure people person something someone thing things paragraph paragraphs text
  minimum maximum least talk speak say asked asking ask call phone`
    .split(/\s+/)
    .filter(Boolean),
);

export function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []).map((w) => w.replace(/'s$/, ""));
}

function sentences(text: string): string[] {
  return text
    .replace(/\b(mr|mrs|ms|dr|prof|st|e\.g|i\.e|etc|vs)\./gi, "$1")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /[a-z]/i.test(s));
}

function stem(w: string): string {
  return w
    .replace(/ies$/, "y")
    .replace(/(ing|ed|es|ly|s)$/, "")
    .replace(/e$/, "");
}

/** The text without short lines that don't end a sentence: an email's
 *  greeting, closing and signature ("Dear Sam,", "Best regards,", "Claire"). */
function bodyText(text: string): string {
  return text
    .split("\n")
    .filter((line) => words(line).length > 4 || /[.!?]\s*$/.test(line))
    .join("\n");
}

/** Share of distinct words, averaged over every run of 50 words (the
 *  moving-average type-token ratio), so short and long texts compare fairly. */
function variety(ws: string[]): number {
  if (!ws.length) return 0;
  const size = Math.min(50, ws.length);
  let sum = 0;
  let windows = 0;
  for (let i = 0; i + size <= ws.length; i++) {
    sum += new Set(ws.slice(i, i + size)).size / size;
    windows++;
  }
  return sum / windows;
}

function round(n: number, places = 1) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

function list(items: string[], max = 5) {
  const shown = items.slice(0, max).map((i) => `“${i}”`);
  return items.length > max
    ? `${shown.join(", ")} and ${items.length - max} more`
    : shown.join(", ");
}

const LOW_LEVELS: Level[] = ["A1", "A2"];

// ------------------------------------------------------------ shared checks

/** The prompt's content words, in the order they first appear. */
export function taskKeywords(prompt: string, max = 8): string[] {
  const clean = prompt.replace(/\(\d+\s*[–-]\s*\d+\s*words?\)/gi, "");
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of words(clean)) {
    if (w.length < 5 || STOPWORDS.has(w) || TASK_WORDS.has(w)) continue;
    const s = stem(w);
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(w);
    if (out.length >= max) break;
  }
  return out;
}

function covers(answerStems: string[], keyword: string): boolean {
  const k = stem(keyword);
  const prefix = k.slice(0, Math.min(k.length, 5));
  return answerStems.some((s) => s === k || (prefix.length >= 5 && s.startsWith(prefix)));
}

function keywordCheck(prompt: string, ws: string[], passShare: number): Check | null {
  const keys = taskKeywords(prompt);
  if (keys.length < 2) return null;
  const stems = [...new Set(ws.map(stem))];
  const missing = keys.filter((k) => !covers(stems, k));
  const share = (keys.length - missing.length) / keys.length;
  const status: CheckStatus =
    share >= passShare ? "pass" : share >= passShare / 2 ? "warn" : "fail";
  return {
    id: "task",
    label: "Covers the task",
    status,
    detail:
      missing.length === 0
        ? "You used every key word from the task."
        : `You used ${keys.length - missing.length} of ${keys.length} key words from the task. Not used: ${list(missing)}.`,
    tip: "Answer every part of the task. Go back to the prompt and make sure each point it asks for is in your answer.",
  };
}

const LINKERS = [
  "however",
  "moreover",
  "furthermore",
  "in addition",
  "additionally",
  "therefore",
  "consequently",
  "as a result",
  "although",
  "even though",
  "whereas",
  "because",
  "and",
  "so that",
  "first",
  "firstly",
  "secondly",
  "then",
  "after that",
  "finally",
  "in conclusion",
  "to sum up",
  "for example",
  "for instance",
  "on the other hand",
  "nevertheless",
  "despite",
  "in spite of",
  "also",
  "besides",
  "meanwhile",
  "otherwise",
  "unless",
  "instead",
  "but",
  "so",
  "and then",
  "that's why",
  "this means",
];

function linkerCheck(text: string, level: Level, scale = 1): Check {
  const lower = ` ${text.toLowerCase().replace(/[^a-z' ]+/g, " ")} `;
  const found = LINKERS.filter((l) => lower.includes(` ${l} `));
  const base = level === "A1" ? 1 : level === "A2" ? 2 : 4;
  const target = Math.max(1, Math.round(base * scale));
  const status: CheckStatus =
    found.length >= target ? "pass" : found.length >= Math.ceil(target / 2) ? "warn" : "fail";
  return {
    id: "linking",
    label: "Linking words",
    status,
    detail: found.length
      ? `You used ${found.length} different linking word${found.length > 1 ? "s" : ""}: ${list(found, 6)}.`
      : "No linking words found.",
    tip: LOW_LEVELS.includes(level)
      ? "Join your ideas with simple words such as and, but, because, so, then."
      : "Connect your ideas with words such as however, for example, as a result, on the other hand.",
  };
}

function varietyCheck(ws: string[], minWords: number): Check | null {
  if (ws.length < minWords) return null;
  const v = variety(ws);
  const status: CheckStatus = v >= 0.72 ? "pass" : v >= 0.62 ? "warn" : "fail";
  return {
    id: "variety",
    label: "Range of vocabulary",
    status,
    detail: `${new Set(ws).size} different words out of ${ws.length}. Variety score ${Math.round(v * 100)}% (72% or more is good).`,
    tip: "Use a wider range of words: avoid repeating the same ones, and use more precise verbs and nouns.",
  };
}

function repetitionCheck(ws: string[]): Check | null {
  if (ws.length < 40) return null;
  const counts = new Map<string, number>();
  for (const w of ws) {
    if (w.length < 4 || STOPWORDS.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const limit = Math.max(3, Math.round(ws.length / 40));
  const repeated = [...counts]
    .filter(([, n]) => n > limit)
    .sort((a, b) => b[1] - a[1])
    .map(([w, n]) => `${w} ×${n}`);
  return {
    id: "repetition",
    label: "Repeated words",
    status: repeated.length === 0 ? "pass" : repeated.length <= 2 ? "warn" : "fail",
    detail: repeated.length ? `Used often: ${list(repeated)}.` : "No word is overused.",
    tip: "Replace some repeated words with synonyms or pronouns (it, this, they).",
  };
}

/** Common mistakes made by French speakers, with the correct form. */
export const COMMON_ERRORS: { re: RegExp; fix: string }[] = [
  { re: /\binformations\b/gi, fix: "information (no -s)" },
  { re: /\badvices\b/gi, fix: "advice (no -s)" },
  { re: /\bequipments\b/gi, fix: "equipment (no -s)" },
  { re: /\bfurnitures\b/gi, fix: "furniture (no -s)" },
  { re: /\bfeedbacks\b/gi, fix: "feedback (no -s)" },
  { re: /\bknowledges\b/gi, fix: "knowledge (no -s)" },
  { re: /\bsoftwares\b/gi, fix: "software (no -s)" },
  { re: /\bhomeworks\b/gi, fix: "homework (no -s)" },
  { re: /\bpeoples\b/gi, fix: "people" },
  { re: /\b(i am|i'm|we are|we're|they are|they're) agree\b/gi, fix: "I agree / we agree" },
  { re: /\bdiscuss(ed|es|ing)? about\b/gi, fix: "discuss (no “about”)" },
  { re: /\bexplain(ed|s|ing)? (me|him|her|us|them)\b/gi, fix: "explain to me / to him…" },
  {
    re: /\bsince (\d+|one|two|three|four|five|six|seven|eight|nine|ten|several|many) (years?|months?|weeks?|days?|hours?)\b/gi,
    fix: "for + a length of time (for three years)",
  },
  { re: /\bdepend(s|ed|ing)? of\b/gi, fix: "depend on" },
  { re: /\b(could|should|would) of\b/gi, fix: "could have / should have / would have" },
  { re: /\balot\b/gi, fix: "a lot" },
  { re: /\bin the same time\b/gi, fix: "at the same time" },
  {
    re: /\bassist(ed|s|ing)? (to|at) (the |a |our |this )?(meeting|conference|training|event)/gi,
    fix: "attend a meeting",
  },
  {
    re: /\bmore (easy|cheap|fast|big|small|quick|simple|nice|good|bad)\b/gi,
    fix: "easier, cheaper, faster… / better, worse",
  },
  { re: /\bmore better\b/gi, fix: "better" },
  { re: /\bresponsible of\b/gi, fix: "responsible for" },
  { re: /\binterested by\b/gi, fix: "interested in" },
  { re: /\bdifferent of\b/gi, fix: "different from" },
  { re: /\bmarried with\b/gi, fix: "married to" },
  {
    re: /\barriv(e|ed|es|ing) to (paris|london|the office|work|france|the airport)\b/gi,
    fix: "arrive in (a city) / at (a place)",
  },
  { re: /\bwait(ed|s|ing)? (me|you|him|her|us|them)\b/gi, fix: "wait for me / for you…" },
  { re: /\bon internet\b|\bin internet\b|\bon the internet's\b/gi, fix: "on the internet" },
  { re: /\bplease find joined\b/gi, fix: "please find attached" },
  {
    re: /\b(do|did|does|doing) (a|an|some) (mistakes?|efforts?|decisions?)\b/gi,
    fix: "make a mistake / an effort / a decision",
  },
  { re: /\b(make|made|making) (a )?(photo|picture)s?\b/gi, fix: "take a photo" },
  { re: /\bi have (\d+|twenty|thirty|forty|fifty) years\b(?! of)/gi, fix: "I am … years old" },
];

function errorCheck(text: string): Check {
  const found: string[] = [];
  for (const { re, fix } of COMMON_ERRORS) {
    for (const m of text.matchAll(re)) found.push(`${m[0]}” → “${fix}`);
  }
  return {
    id: "errors",
    label: "Common mistakes",
    status: found.length === 0 ? "pass" : found.length <= 2 ? "warn" : "fail",
    detail: found.length
      ? `Check: ${found.map((f) => `“${f}”`).join("; ")}.`
      : "None of the common mistakes we look for were found.",
    tip: "Correct the mistakes listed. These are frequent for French speakers and examiners notice them.",
  };
}

// ------------------------------------------------------------------- scoring

const WEIGHTS: Record<string, number> = { length: 2, task: 2, time: 2 };

export function scoreChecks(checks: Check[]): number {
  let total = 0;
  let got = 0;
  for (const c of checks) {
    const w = WEIGHTS[c.id] ?? 1;
    total += w;
    got += w * (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0);
  }
  return total ? Math.round((got / total) * 100) : 0;
}

function finish(level: Level, checks: Check[], stats: Record<string, number>): Marked {
  const overall = scoreChecks(checks);
  const passed = checks.filter((c) => c.status === "pass").length;
  const order: Record<CheckStatus, number> = { fail: 0, warn: 1, pass: 2 };
  const tips = [...checks]
    .filter((c) => c.status !== "pass" && c.tip)
    .sort(
      (a, b) => order[a.status] - order[b.status] || (WEIGHTS[b.id] ?? 1) - (WEIGHTS[a.id] ?? 1),
    )
    .slice(0, 4)
    .map((c) => c.tip!);
  const summary =
    passed === checks.length
      ? `All ${checks.length} checks passed. Well done.`
      : `${passed} of ${checks.length} checks passed. ${
          overall >= 70
            ? "A solid answer:"
            : overall >= 45
              ? "A fair start:"
              : "Keep working on it:"
        } start with the first tip below.`;
  return { feedback: { kind: "auto", level, checks, tips, summary, stats }, overall };
}

// ------------------------------------------------------------------- writing

export function parseWordRange(prompt: string): [number, number] | null {
  const m = prompt.match(/\((\d+)\s*[–-]\s*(\d+)\s*words?\)/i);
  return m ? [parseInt(m[1], 10), parseInt(m[2], 10)] : null;
}

const DEFAULT_RANGE: Record<Level, [number, number]> = {
  A1: [30, 50],
  A2: [50, 80],
  B1: [80, 120],
  B2: [120, 180],
  C1: [180, 250],
  C2: [200, 300],
};

const EMAIL_TASK = /\b(e-?mail|reply|letter|message|note to|write to)\b/i;
const FORMAL_TASK =
  /\b(formal|manager|client|customer|complain\w*|appl(y|ication)|director|supplier|hr|company|landlord|colleague|team|boss|mr\.?|ms\.?|mrs\.?)\b/i;
const INFORMAL =
  /\b(gonna|wanna|gotta|yeah|yep|nope|ok|okay|cool|guys|stuff|kinda|btw|asap|thx|pls)\b/gi;
const CONTRACTION = /\b[a-z]+'(m|re|s|ve|ll|d|t)\b/gi;

export function checkWriting(
  text: string,
  task: { prompt_text: string; cefr_level: Level },
): Marked {
  const ws = words(text);
  const body = bodyText(text);
  const sents = sentences(body);
  const level = task.cefr_level;
  const [min, max] = parseWordRange(task.prompt_text) ?? DEFAULT_RANGE[level];
  const checks: Check[] = [];

  // Length
  const n = ws.length;
  const inRange = n >= min && n <= max;
  const near = n >= min * 0.85 && n <= max * 1.15;
  checks.push({
    id: "length",
    label: "Length",
    status: inRange ? "pass" : near ? "warn" : "fail",
    detail: `${n} words; the task asks for ${min}–${max}.`,
    tip:
      n < min
        ? `Write more: add details or examples until you reach at least ${min} words.`
        : `Cut your answer down to ${max} words or fewer: keep only what the task asks for.`,
  });

  const task1 = keywordCheck(task.prompt_text, ws, 0.5);
  if (task1) checks.push(task1);

  // Email layout
  if (EMAIL_TASK.test(task.prompt_text)) {
    const head = text.trim().split("\n").slice(0, 2).join(" ");
    const tail = text.trim().slice(-160);
    const greeting = /^\s*(dear|hi|hello|good (morning|afternoon|evening)|to whom)\b/i.test(head);
    const closing =
      /\b(regards|sincerely|best( wishes)?|thanks|thank you|cheers|yours|see you|take care|all the best)\b/i.test(
        tail,
      );
    checks.push({
      id: "format",
      label: "Email layout",
      status: greeting && closing ? "pass" : greeting || closing ? "warn" : "fail",
      detail:
        greeting && closing
          ? "Your message opens with a greeting and ends with a closing."
          : `Missing ${[!greeting && "a greeting (Dear…, Hello…)", !closing && "a closing (Best regards, Thanks…)"].filter(Boolean).join(" and ")}.`,
      tip: "Start an email with a greeting (Dear Mr Diallo, / Hello Sam,) and end with a closing (Best regards, / Thanks,) and your name.",
    });
  }

  // Paragraphs
  if (n >= 80) {
    const paras = text.split(/\n\s*\n|\n(?=\s*\S)/).filter((p) => words(p).length >= 3).length;
    const need = n >= 150 ? 3 : 2;
    checks.push({
      id: "paragraphs",
      label: "Paragraphs",
      status: paras >= need ? "pass" : paras >= need - 1 && paras > 1 ? "warn" : "fail",
      detail: `${paras} paragraph${paras === 1 ? "" : "s"}; aim for ${need} or more at this length.`,
      tip: "Split your answer into paragraphs, one main idea each, so it is easy to follow.",
    });
  }

  checks.push(linkerCheck(text, level));

  // Sentences
  if (sents.length) {
    const lengths = sents.map((s) => words(s).length);
    const long = lengths.filter((l) => l > 35).length;
    const lowerStart = sents.filter((s) => /^[a-z]/.test(s)).length;
    const noEnd = /[.!?)"”]\s*$/.test(body.trim()) ? 0 : 1;
    const issues = long + lowerStart + noEnd;
    const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const parts = [
      `${sents.length} sentence${sents.length === 1 ? "" : "s"}, ${round(avg)} words each on average.`,
      long ? `${long} over 35 words.` : "",
      lowerStart
        ? `${lowerStart} start${lowerStart === 1 ? "s" : ""} without a capital letter.`
        : "",
      noEnd ? "The text does not end with a full stop." : "",
    ];
    checks.push({
      id: "sentences",
      label: "Sentences and punctuation",
      status: issues === 0 ? "pass" : issues <= 2 ? "warn" : "fail",
      detail: parts.filter(Boolean).join(" "),
      tip: "Start each sentence with a capital letter, end it with a full stop, and split sentences longer than about 30 words.",
    });
  }

  const v = varietyCheck(ws, 30);
  if (v) checks.push(v);
  const r = repetitionCheck(ws);
  if (r) checks.push(r);

  // Register
  if (FORMAL_TASK.test(task.prompt_text) && !LOW_LEVELS.includes(level)) {
    const informal = [...new Set((text.match(INFORMAL) ?? []).map((w) => w.toLowerCase()))];
    const contractions = (text.match(CONTRACTION) ?? []).length;
    const issues = informal.length + (contractions > 2 ? 1 : 0);
    checks.push({
      id: "register",
      label: "Professional tone",
      status: issues === 0 ? "pass" : issues <= 1 ? "warn" : "fail",
      detail: [
        informal.length ? `Informal words: ${list(informal)}.` : "",
        contractions
          ? `${contractions} contraction${contractions === 1 ? "" : "s"} (I'm, don't…).`
          : "",
        issues === 0 ? "The tone suits a work message." : "",
      ]
        .filter(Boolean)
        .join(" "),
      tip: "For a work message, avoid informal words (ok, stuff, gonna) and prefer full forms (I am, do not).",
    });
  }

  checks.push(errorCheck(text));

  return finish(level, checks, { words: n, sentences: sents.length });
}

// ------------------------------------------------------------------ speaking

const FILLERS = /\b(um+|uh+|erm+|er|ah+|hmm+|you know|i mean)\b/gi;

export function checkSpeaking(
  transcript: string,
  task: { prompt_text: string; cefr_level: Level },
  seconds: { spoken: number; target: number },
): Marked {
  const ws = words(transcript);
  const level = task.cefr_level;
  const n = ws.length;
  const minutes = Math.max(seconds.spoken, 1) / 60;
  const wpm = Math.round(n / minutes);
  const checks: Check[] = [];

  // Speaking time
  const share = seconds.spoken / seconds.target;
  checks.push({
    id: "time",
    label: "Speaking time",
    status: share >= 0.5 ? "pass" : share >= 0.3 ? "warn" : "fail",
    detail: `You spoke for ${Math.round(seconds.spoken)} s of the ${seconds.target} s available.`,
    tip: `Keep talking for longer: aim for at least ${Math.round(seconds.target / 2)} seconds. Give reasons and examples.`,
  });

  if (n < 5) {
    checks.push({
      id: "heard",
      label: "Speech heard",
      status: "fail",
      detail: "We could hardly hear any words in the recording.",
      tip: "Check your microphone, speak clearly and close to it, then record again.",
    });
    return finish(level, checks, { words: n, wpm, seconds: Math.round(seconds.spoken) });
  }

  // Pace
  checks.push({
    id: "pace",
    label: "Pace",
    status: wpm >= 90 && wpm <= 180 ? "pass" : wpm >= 60 && wpm <= 210 ? "warn" : "fail",
    detail: `About ${wpm} words a minute (90–180 is a comfortable pace).`,
    tip:
      wpm < 90
        ? "Try to speak more continuously, with shorter pauses. Prepare a few useful phrases in advance."
        : "Slow down a little so each word is clear.",
  });

  // Fillers
  const fillers = (transcript.match(FILLERS) ?? []).length;
  const per100 = (fillers / n) * 100;
  checks.push({
    id: "fillers",
    label: "Hesitation words",
    status: per100 <= 3 ? "pass" : per100 <= 7 ? "warn" : "fail",
    detail: fillers
      ? `${fillers} hesitation word${fillers === 1 ? "" : "s"} (um, uh, you know…).`
      : "No hesitation words heard.",
    tip: "When you need time to think, pause silently or use a phrase such as “Let me think…” instead of um or uh.",
  });

  const task1 = keywordCheck(task.prompt_text, ws, 0.4);
  if (task1) checks.push(task1);
  checks.push(linkerCheck(transcript, level, n < 80 ? 0.5 : 1));
  const v = varietyCheck(ws, 25);
  if (v) checks.push(v);
  checks.push(errorCheck(transcript));

  return finish(level, checks, { words: n, wpm, seconds: Math.round(seconds.spoken) });
}
