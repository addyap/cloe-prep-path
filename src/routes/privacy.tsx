import { createFileRoute } from "@tanstack/react-router";
import { PublicPageShell } from "@/components/public-page-shell";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — CLOE Prep" },
      {
        name: "description",
        content:
          "How CLOE Prep collects, uses, and protects your data — what we store, which third parties we share with, and your GDPR rights.",
      },
      { property: "og:url", content: "https://cloe.antonyaddy.com/privacy" },
    ],
    links: [{ rel: "canonical", href: "https://cloe.antonyaddy.com/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <PublicPageShell>
      <h1 className="text-3xl md:text-4xl font-bold text-primary">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: 8 December 2026</p>

      <div className="mt-8 space-y-8 text-sm md:text-base leading-relaxed text-foreground/90">
        <section>
          <h2 className="text-lg font-semibold text-foreground">1. Who we are</h2>
          <p className="mt-2">
            CLOE Prep is published by Antony Addy, an independent{" "}
            <span lang="fr">auto-entrepreneur</span> (certified{" "}
            <span lang="fr">Formateur Professionnel d'Adultes</span>) registered in France.
          </p>
          <p className="mt-2">
            Address: 135 rue Henri Vadon, Résidence des Arènes, 83600 Fréjus, France
            <br />
            SIRET: 48317889300028
            <br />
            Contact: formations@antonyaddy.com
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">2. What we collect</h2>
          <p className="mt-2">
            CLOE Prep has no accounts and no sign-in. Depending on how you use the app, the
            following is created:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>
              Your practice activity: answers, scores, CEFR level estimates, and session history, so
              the app can track your progress and adapt difficulty. This stays in your browser.
            </li>
            <li>
              Text you write for writing practice, and the transcript of what you say for speaking
              practice. Both are checked on your device and saved in your browser; your raw audio
              recording is not kept or uploaded.
            </li>
            <li>
              Standard technical data (IP address, browser type, pages visited) via our hosting and
              analytics providers.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">3. How we use third parties</h2>
          <p className="mt-2">We share the minimum data necessary with:</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>
              <strong>Your own browser</strong> — your profile, answers and progress are saved only
              in your browser on your device (local storage). There is no account and no server
              database: we never receive them, and clearing your browser data or using &ldquo;Reset
              my progress&rdquo; deletes them.
            </li>
            <li>
              <strong>Hugging Face</strong> — the first time you use speaking practice or play audio
              that isn't pre-recorded, your browser downloads the speech models from Hugging Face,
              which sees your IP address like any website. Your writing and recordings are never
              sent there or anywhere else: transcription and feedback run on your device.
            </li>
            <li>
              <strong>Vercel</strong> — hosts the website itself.
            </li>
            <li>
              <strong>Stripe</strong> — if you subscribe to a paid plan, Stripe processes your
              payment directly. We never see or store your card details.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">4. Why we process your data</h2>
          <p className="mt-2">
            To provide the service you asked for (practice sessions, automatic feedback, progress
            tracking) and — if you subscribe — to bill you. We do not sell your data or use it for
            advertising.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">5. How long we keep it</h2>
          <p className="mt-2">
            Your practice history stays in your browser until you clear your browser data or press
            &ldquo;Reset my progress&rdquo; on your profile. We keep billing records, if you ever
            subscribe, for as long as the law requires.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">6. Your rights</h2>
          <p className="mt-2">
            If you're in the EU/EEA, UK, or a jurisdiction with similar protections, you have the
            right to access, correct, export, or delete your personal data, and to object to or
            restrict certain processing. To exercise any of these rights, email
            formations@antonyaddy.com. You can also lodge a complaint with your local data
            protection authority — in France, the CNIL (www.cnil.fr).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">7. Changes to this policy</h2>
          <p className="mt-2">
            We may update this policy as the app evolves. We'll update the "last updated" date above
            when we do.
          </p>
        </section>

        <p className="text-xs text-muted-foreground italic">
          This policy describes our current data practices in plain language. It isn't a substitute
          for legal advice specific to your situation.
        </p>
      </div>
    </PublicPageShell>
  );
}
