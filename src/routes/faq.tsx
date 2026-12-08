import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicPageShell } from "@/components/public-page-shell";

const FAQS: Array<{ q: string; a: React.ReactNode; plainAnswer: string }> = [
  {
    q: "Is CLOE Prep official CLOE material?",
    a: "No. CLOE Prep is an independent study tool built to mirror the format and difficulty of the real exam, but it isn't affiliated with, endorsed by, or connected to the official CLOE certification or the organisations that deliver it.",
    plainAnswer:
      "No. CLOE Prep is an independent study tool built to mirror the format and difficulty of the real exam, but it isn't affiliated with, endorsed by, or connected to the official CLOE certification or the organisations that deliver it.",
  },
  {
    q: "Do I need to create an account?",
    a: 'No — click "Get started" and you\'re straight into the app. There are no accounts: your progress is saved in your browser on this device, so use the same browser to pick up where you left off.',
    plainAnswer:
      'No — click "Get started" and you\'re straight into the app. There are no accounts: your progress is saved in your browser on this device, so use the same browser to pick up where you left off.',
  },
  {
    q: "What's free, and what needs a Pro plan?",
    a: (
      <>
        Everything is free during launch, including writing practice, the speaking simulator, full
        mock exams, and instant feedback — there's nothing to pay for. See{" "}
        <Link to="/pricing" className="underline">
          Pricing
        </Link>
        .
      </>
    ),
    plainAnswer:
      "Everything is free during launch, including writing practice, the speaking simulator, full mock exams, and instant feedback — there's nothing to pay for.",
  },
  {
    q: "How does the writing and speaking feedback work?",
    a: "Your answer is checked on your own device — nothing is uploaded. Speaking recordings are first turned into text by a speech-recognition model that runs in your browser. Automatic checks then look at length, how well you covered the task, linking words, vocabulary range, common mistakes made by French speakers and, for speaking, your pace and speaking time. You get a checklist, a percentage of checks passed and tips. It isn't an examiner's mark and doesn't give a CEFR level.",
    plainAnswer:
      "Your answer is checked on your own device and nothing is uploaded. Speaking recordings are turned into text in your browser, then automatic checks look at length, task coverage, linking words, vocabulary, common mistakes and, for speaking, pace and time. You get a checklist, a score and tips. It isn't an examiner's mark and doesn't give a CEFR level.",
  },
  {
    q: "Will I have to pay eventually?",
    a: "CLOE Prep is free during launch. If paid plans are introduced later, they'll be announced on this site before they apply — see our Refund Policy for how billing would work.",
    plainAnswer:
      "CLOE Prep is free during launch. If paid plans are introduced later, they'll be announced on this site before they apply.",
  },
  {
    q: "Is my data safe?",
    a: (
      <>
        Yes — we only share what's needed with the providers that run the service (hosting and
        payments), we never sell your data, and you can request deletion at any time. Full details
        in our{" "}
        <Link to="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </>
    ),
    plainAnswer:
      "Yes — we only share what's needed with the providers that run the service (hosting and payments), we never sell your data, and you can request deletion at any time.",
  },
  {
    q: "What CEFR levels does CLOE Prep cover?",
    a: "All six — A1 through C2 — across every skill.",
    plainAnswer: "All six - A1 through C2 - across every skill.",
  },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — CLOE Prep" },
      {
        name: "description",
        content: "Common questions about CLOE Prep — pricing, accounts, feedback, and data.",
      },
      { property: "og:url", content: "https://cloe.antonyaddy.com/faq" },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.plainAnswer },
          })),
        },
      },
    ],
    links: [{ rel: "canonical", href: "https://cloe.antonyaddy.com/faq" }],
  }),
  component: FaqPage,
});

function FaqPage() {
  return (
    <PublicPageShell>
      <h1 className="text-3xl md:text-4xl font-bold text-primary">Frequently asked questions</h1>
      <div className="mt-8 space-y-6">
        {FAQS.map((f) => (
          <div key={f.q} className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-semibold text-foreground">{f.q}</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
          </div>
        ))}
      </div>
    </PublicPageShell>
  );
}
