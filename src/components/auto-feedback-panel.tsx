import { AlertTriangle, CheckCircle2, Info, Sparkles, Trophy, XCircle } from "lucide-react";
import type { AutoFeedback, CheckStatus } from "@/lib/auto-feedback";
import { cn } from "@/lib/utils";

const STATUS: Record<CheckStatus, { icon: typeof CheckCircle2; className: string; label: string }> =
  {
    pass: { icon: CheckCircle2, className: "text-success", label: "Passed" },
    warn: {
      icon: AlertTriangle,
      className: "text-amber-600 dark:text-amber-400",
      label: "Could be better",
    },
    fail: { icon: XCircle, className: "text-destructive", label: "Needs work" },
  };

/** Results of the automatic checks for a writing or speaking answer. */
export function AutoFeedbackPanel({
  feedback,
  overall,
  strongAnswer,
}: {
  feedback: AutoFeedback;
  overall: number;
  /** What a strong answer to this task does, from the question bank. */
  strongAnswer?: string | null;
}) {
  return (
    <>
      <div className="mt-4 rounded-3xl bg-card border border-border shadow-card p-6 md:p-8">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-accent/10 text-accent flex items-center justify-center">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
              Task level
            </div>
            <div className="text-3xl font-bold text-primary">{feedback.level}</div>
          </div>
          <div className="ml-auto text-right">
            <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
              Checks passed
            </div>
            <div className="text-3xl font-bold text-accent">{overall}%</div>
          </div>
        </div>
        <p className="mt-4 text-sm text-foreground/80">{feedback.summary}</p>
        <p className="mt-3 flex gap-2 text-xs text-muted-foreground">
          <Info className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>
            Automatic checks run on your device. They look at length, task coverage, structure and
            common mistakes; they are not an examiner's mark and don't give a CEFR level.
          </span>
        </p>
      </div>

      <ul className="mt-5 grid sm:grid-cols-2 gap-3">
        {feedback.checks.map((c) => {
          const s = STATUS[c.status];
          const Icon = s.icon;
          return (
            <li key={c.id} className="rounded-2xl bg-card border border-border p-4">
              <div className="flex items-center gap-2">
                <Icon className={cn("h-5 w-5 flex-shrink-0", s.className)} aria-hidden="true" />
                <div className="font-semibold text-foreground">{c.label}</div>
                <span className="ml-auto text-xs font-semibold text-muted-foreground">
                  {s.label}
                </span>
              </div>
              <p className="mt-2 text-sm text-foreground/80">{c.detail}</p>
            </li>
          );
        })}
      </ul>

      {feedback.tips.length > 0 && (
        <div className="mt-5 rounded-2xl border-2 border-accent/30 bg-accent/5 p-5">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Sparkles className="h-4 w-4 text-accent" /> What to work on
          </div>
          <ol className="mt-3 space-y-2 list-decimal pl-5">
            {feedback.tips.map((t, i) => (
              <li key={i} className="text-sm text-foreground/90">
                {t}
              </li>
            ))}
          </ol>
        </div>
      )}

      {strongAnswer && (
        <div className="mt-5 rounded-2xl border border-border bg-card p-5">
          <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
            What a strong {feedback.level} answer does
          </div>
          <p className="mt-3 text-sm md:text-base text-foreground leading-relaxed">
            {strongAnswer}
          </p>
        </div>
      )}
    </>
  );
}
