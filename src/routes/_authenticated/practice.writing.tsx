import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { PenLine, Timer, Loader2, RotateCcw, ArrowRight, AlertCircle } from "lucide-react";
import { db } from "@/lib/local-db";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PracticeErrorState, PracticeRouteError } from "@/components/practice-error";
import { ReportIssueDialog } from "@/components/report-issue-dialog";
import { ProFreeBadge } from "@/components/pro-free-badge";
import { cn } from "@/lib/utils";
import { checkWriting, parseWordRange, type AutoFeedback } from "@/lib/auto-feedback";
import { saveWritingAttempt } from "@/lib/attempts";
import { AutoFeedbackPanel } from "@/components/auto-feedback-panel";

export const Route = createFileRoute("/_authenticated/practice/writing")({
  head: () => ({ meta: [{ title: "Writing practice — CLOE Prep" }] }),
  component: WritingPractice,
  errorComponent: PracticeRouteError,
});

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
type Level = (typeof LEVELS)[number];

type Prompt = {
  id: string;
  cefr_level: Level;
  context_tag: string;
  prompt_text: string;
  explanation: string | null;
};

function countWords(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function WritingPractice() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState<Prompt | null>(null);
  const [text, setText] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AutoFeedback | null>(null);
  const [overall, setOverall] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data, error: qError } = await db
          .from("questions")
          .select("id,cefr_level,context_tag,prompt_text,explanation")
          .eq("skill", "writing")
          .eq("type", "prompt");
        if (qError) throw qError;
        setPrompts((data ?? []) as Prompt[]);
      } catch (err) {
        console.error(err);
        setLoadError("We couldn't load the writing prompts. Please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!current || feedback) return;
    if (!startedAt.current) startedAt.current = Date.now();
    const id = setInterval(() => {
      if (startedAt.current) setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [current, feedback]);

  const words = useMemo(() => countWords(text), [text]);
  const range = current ? parseWordRange(current.prompt_text) : null;
  const inRange = range ? words >= range[0] && words <= range[1] : true;

  function pick(p: Prompt) {
    setCurrent(p);
    setText("");
    setElapsed(0);
    startedAt.current = null;
    setFeedback(null);
    setOverall(null);
    setError(null);
  }

  function reset() {
    setCurrent(null);
    setText("");
    setFeedback(null);
    setOverall(null);
    setError(null);
    startedAt.current = null;
    setElapsed(0);
  }

  async function submit() {
    if (!current || !text.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = checkWriting(text.trim(), current);
      await saveWritingAttempt(current.id, text.trim(), res);
      setFeedback(res.feedback);
      setOverall(res.overall);
    } catch (e: unknown) {
      console.error(e);
      setError("Couldn't check your response. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function revise() {
    setFeedback(null);
    setOverall(null);
    startedAt.current = Date.now() - elapsed * 1000;
  }

  if (loadError) {
    return <PracticeErrorState message={loadError} />;
  }

  if (loading) {
    return (
      <AppShell>
        <div className="p-10 flex items-center justify-center text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
        </div>
      </AppShell>
    );
  }

  if (!loading && prompts.length === 0) {
    return (
      <PracticeErrorState message="No writing prompts are available right now. Please try again later." />
    );
  }

  // Prompt picker
  if (!current) {
    return (
      <AppShell>
        <div className="p-5 md:p-10 max-w-3xl mx-auto">
          <Link to="/practice" className="text-sm text-muted-foreground hover:text-foreground">
            ← All practice
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <PenLine className="h-6 w-6 text-accent" />
            <h1 className="text-2xl md:text-3xl font-bold text-primary">Writing practice</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Pick a professional task. You'll write a response, then get instant automatic feedback.
          </p>
          <div className="mt-3">
            <ProFreeBadge />
          </div>
          <div className="mt-6 grid gap-3">
            {prompts.map((p) => {
              const title = p.prompt_text.split("\n")[0];
              const r = parseWordRange(p.prompt_text);
              return (
                <button
                  key={p.id}
                  onClick={() => pick(p)}
                  className="text-left rounded-2xl border-2 border-border bg-card p-5 hover:border-accent/60 hover:bg-accent/5 transition"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold uppercase tracking-wider bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                      {p.cefr_level}
                    </span>
                    <span className="text-muted-foreground capitalize">
                      {p.context_tag.replace(/_/g, " ")}
                    </span>
                    {r && (
                      <span className="ml-auto text-muted-foreground">
                        {r[0]}–{r[1]} words
                      </span>
                    )}
                  </div>
                  <div className="mt-2 font-semibold text-foreground">{title}</div>
                </button>
              );
            })}
            {prompts.length === 0 && (
              <p className="text-sm text-muted-foreground">No prompts available yet.</p>
            )}
          </div>
        </div>
      </AppShell>
    );
  }

  // Feedback report
  if (feedback) {
    return (
      <AppShell>
        <div className="p-5 md:p-10 max-w-3xl mx-auto">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <button onClick={reset} className="hover:text-foreground">
              ← New task
            </button>
            <span>Target: {current.cefr_level}</span>
          </div>

          <AutoFeedbackPanel
            feedback={feedback}
            overall={overall ?? 0}
            strongAnswer={current.explanation}
          />

          <div className="mt-6 flex flex-wrap gap-3 justify-end">
            <Button variant="outline" onClick={reset}>
              Try another task
            </Button>
            <Button
              onClick={revise}
              className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2"
            >
              <RotateCcw className="h-4 w-4" /> Revise & resubmit
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  // Editor
  const [title, ...rest] = current.prompt_text.split("\n");
  const body = rest.join("\n").trim();

  return (
    <AppShell>
      <div className="p-5 md:p-10 max-w-3xl mx-auto">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <button onClick={reset} className="hover:text-foreground">
            ← Change task
          </button>
          <span className="inline-flex items-center gap-1">
            <Timer className="h-4 w-4" /> {Math.floor(elapsed / 60)}:
            {(elapsed % 60).toString().padStart(2, "0")}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider bg-primary/10 text-primary px-2.5 py-1 rounded-full">
            {current.cefr_level} · {current.context_tag.replace(/_/g, " ")}
          </span>
        </div>

        <div className="mt-4 rounded-3xl bg-card border border-border shadow-card p-6">
          <h1 className="text-xl md:text-2xl font-bold text-primary">{title}</h1>
          {body && (
            <p className="mt-3 text-sm md:text-base text-foreground/80 whitespace-pre-wrap leading-relaxed">
              {body}
            </p>
          )}
          <div className="mt-3">
            <ReportIssueDialog questionId={current.id} />
          </div>
        </div>

        <div className="mt-5">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your response here…"
            maxLength={4000}
            className="min-h-[300px] text-base leading-relaxed resize-y rounded-2xl"
            disabled={submitting}
          />
          <div className="mt-2 flex items-center justify-between text-xs">
            <span
              className={cn(
                "font-medium",
                range && !inRange ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {words} words
              {range && (
                <span className="text-muted-foreground">
                  {" "}
                  · target {range[0]}–{range[1]}
                </span>
              )}
            </span>
            <span className="text-muted-foreground">
              {text.length === 0
                ? "Start writing. When you submit, automatic checks give you instant feedback."
                : "Tip: keep a professional, polite register."}
            </span>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-4 flex gap-3">
            <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
            <p className="text-sm text-foreground/90">{error}</p>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <Button
            onClick={submit}
            disabled={!text.trim() || submitting}
            size="lg"
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Checking…
              </>
            ) : (
              <>
                Submit for feedback <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
