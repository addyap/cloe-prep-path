# CLOE Prep health audit — 7 December 2026

Audited `main` at `6d55862` (merge of PR #14 `static-site`). Earlier reports in
this folder were content (pedagogy) audits from August 2026, when the site still
ran on Supabase. This one checks the build, the running app, deployment and
dependencies, so nothing here repeats them.

Evidence is in [`health-audit-2026-12-07/`](health-audit-2026-12-07/): command
output (`*-main.txt` is `main` before any fix, `lint-branch.txt` is after) and
browser screenshots.

The fixes were merged in PR #16 (`e336559`). On 8 December OpenAI was
removed in PR #17 (`f658b1f`), and the housekeeping and Vercel settings
were done; see [Follow-up, 8 December 2026](#follow-up-8-december-2026).

## Results at a glance

| #   | Check                                         | Result                                                                                                                                                                                                                      | Evidence                                                |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 1   | `bun install --frozen-lockfile`               | PASS                                                                                                                                                                                                                        | 197 packages, bun 1.3.14                                |
| 2   | Typecheck `bunx tsc --noEmit`                 | PASS                                                                                                                                                                                                                        | `typecheck-main.txt` (exit 0)                           |
| 3   | Lint `bun run lint`                           | **FAIL on main** (688 errors, 4 warnings) → PASS on branch (0 errors, 4 warnings)                                                                                                                                           | `lint-main.txt`, `lint-branch.txt`                      |
| 4   | Tests `bun run test`                          | PASS, 13/13 on main; 20/20 on branch                                                                                                                                                                                        | `test-main.txt`                                         |
| 5   | Production build `bun run build`              | PASS (Nitro `vercel` preset, 5 s)                                                                                                                                                                                           | `build-main.txt`                                        |
| 6   | Lockfiles                                     | **FAIL on main** (46 of 72 direct deps differ between `package-lock.json` and `bun.lock`) → **fixed**: `bun.lock` only, Vercel installs with Bun                                                                            | see M2                                                  |
| 7   | Every route, served from the production build | PASS: 8 public pages 200, 12 app routes 200, `/legal-notice` 301 → `/mentions-legales`, unknown path 404                                                                                                                    | table below                                             |
| 8   | Main flows in the browser                     | PASS with one bug: onboarding → placement → dashboard, listening (recorded clip plays, answer, feedback), reading, grammar, word bank, writing, speaking, mock exam, progress, profile, pricing. **Streak bug** (H2, fixed) | screenshots                                             |
| 9   | Console and network errors                    | PASS: only `/_vercel/insights/script.js` 404, which exists only on Vercel                                                                                                                                                   | —                                                       |
| 10  | Listening audio files                         | PASS: 222 `audio_url`s, 0 missing files, 0 orphan files, 0 `tts:` placeholders, 0 listening items without audio                                                                                                             | —                                                       |
| 11  | Mobile at 375 px                              | PASS: no horizontal overflow on any page checked; bottom tab bar on app pages                                                                                                                                               | `home-375px.jpg`, `dashboard-streak-before-375px.jpg`   |
| 12  | Supabase removal                              | PASS: no client, calls, env vars or `supabase/` folder remain; only comments, generated types and two `.gitignore` lines (L5)                                                                                               | —                                                       |
| 13  | Kokoro TTS / shared player (PR #15)           | PASS: recorded clips play directly without loading the model; play cap counts down (2 → 1); feedback shows the script                                                                                                       | `listening-player-feedback.jpg`                         |
| 14  | Footer credit and SEO link to thevitrine.fr   | PASS: footer "Website by The Vitrine" → `https://thevitrine.fr/en/`; bar "Websites" → `https://thevitrine.fr/en/#work`, both live                                                                                           | —                                                       |
| 15  | Vercel headers (live site)                    | PASS: `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy, HSTS, nonce CSP on HTML, 1-year immutable fonts and `/assets/*`                                                                              | curl below                                              |
| 16  | SPA / SSR fallback                            | PASS: Nitro's `config.json` sends every non-file path to the server function, so every route renders server-side; no rewrites needed                                                                                        | —                                                       |
| 17  | SEO basics                                    | PASS: public pages have own title, description, canonical, OG image, one `h1`; `robots.txt` blocks app routes and `/api/`; sitemap lists the 8 public pages                                                                 | —                                                       |
| 18  | Accessibility basics                          | PASS with Low findings: no `img` without `alt`, skip link present, `lang="en"`; 2 contrast failures and 1 small tap target (L1, L2)                                                                                         | —                                                       |
| 19  | Committed secrets                             | PASS: no keys or tokens in the tree or anywhere in git history; no `.env` tracked                                                                                                                                           | —                                                       |
| 20  | `npm`/`bun audit`                             | **FAIL on main**: 65 advisories (1 critical, 46 high, 14 moderate, 4 low) → **fixed**: `bun audit` reports none                                                                                                             | `bun-audit.txt`, `npm-audit.txt`, `bun-audit-after.txt` |
| 21  | Pricing rule                                  | PASS: no prices anywhere; pricing page says "Free during launch"                                                                                                                                                            | —                                                       |

### Routes (production build, served locally)

`/` `/pricing` `/faq` `/terms` `/privacy` `/refund-policy` `/mentions-legales`
`/accessibility` → 200 with their own titles. `/dashboard` `/practice` and
`/practice/{listening,reading,grammar-vocab,word-bank,writing,speaking}`
`/mock-exam` `/progress` `/profile` `/onboarding` → 200. `/legal-notice` → 301.
`/nope` → 404. `/sitemap.xml` `/robots.txt` `/og-image.jpg` `/favicon.svg` → 200.

`vite preview` couldn't serve this build (it looks for `dist/server/server.js`,
see L7), so the build in `.vercel/output` was served with
[`scripts/serve-vercel-output.mjs`](../scripts/serve-vercel-output.mjs), now
`npm run preview`: static files first, then the Vercel function, as Vercel
routes them.

### Live headers (`curl -sI https://cloe.antonyaddy.com/…`)

```
/                          200  cache-control: public, max-age=0, must-revalidate
                                content-security-policy: default-src 'self'; script-src 'self' 'nonce-…' …
                                x-frame-options: DENY · x-content-type-options: nosniff · strict-transport-security: max-age=63072000
/fonts/inter-latin-ext.woff2 200 cache-control: public, max-age=31536000, immutable
/audio/passage-….mp3       200  cache-control: public, max-age=0, must-revalidate   (L4)
/kokoro-runtime/…jsep.wasm 200  cache-control: public, max-age=0, must-revalidate   21.6 MB (L4)
/nope                      404
```

## Problems, by severity

### High

**H1. The AI marking endpoints were an open, unlimited OpenAI proxy.**
**Fixed in code** (`875cd75`), with two dashboard steps left for you.
`evaluateWriting` (`src/lib/writing-feedback.functions.ts`) and
`POST /api/speaking/evaluate` need no sign-in (there are no accounts) and had
no rate limit. Both took the task text from the browser, and the writing
function put it straight into the model prompt, with no length cap, so anyone
could POST their own text and use the site's `OPENAI_API_KEY` for free. The
speaking endpoint accepted 20 MB uploads for transcription. The risk was cost and
key abuse, not data loss.

Now `src/lib/ai-guard.server.ts`:

- looks the task text and level up in `questions.json` by `question_id`, so a
  request can only get one of the bank's 72 writing or 108 speaking tasks
  marked; the browser no longer sends `prompt_text`;
- caps writing at 4,000 characters (the longest task asks for 250 words; the
  textarea enforces it too) and recordings at 8 MB (answers stop at 150 s),
  checked from `Content-Length` before the upload is parsed;
- allows each IP 20 evaluations per 10 minutes, then answers 429 (speaking,
  with `Retry-After: 600`) or `RATE_LIMIT` (writing), and the learner sees "Too
  many evaluations in a short time…".

Checked against the production build with curl: an unknown id, or a reading
question's id, is refused (`UNKNOWN_TASK` / 400); 4,100 characters is refused;
a 9 MB upload gets 413; one IP's 21st request is refused while another IP still
gets through. In the browser, a real writing submission still goes through
(locally it then stops at the missing API key). `tests/ai-guard.test.ts` covers
task lookup, the limit window and IP detection.

**Still to do in dashboards (only you can):** the limit is kept in memory per
server instance, so a caller spread across many instances gets more. Add a
Vercel Firewall rate-limit rule on `/_serverFn/*` and `/api/speaking/*` (for
example 30 requests per 10 minutes per IP), and set a monthly budget on the
OpenAI project behind `OPENAI_API_KEY`.

**Update (8 December 2026):** superseded. OpenAI was removed in PR #17
(`f658b1f`, deployed): speaking answers are transcribed in the browser by
Whisper and both skills are marked by rule-based checks on the device, so
there is no marking endpoint and no API key left. The Firewall rule and
spend cap are no longer needed, and `OPENAI_API_KEY` has been deleted from
Vercel.

**H2. Streak showed 0 on the day a learner practised (France).** **Fixed**
(`56bc94f`). `computeStreak` and the streak heatmap set _local_ midnight, then
read the date with `toISOString()` (UTC). In France local midnight is 23:00 UTC
the day before, so today's practice never counted: the dashboard said
"0 days" while Progress said 1, the 7-Day Streak badge came a day late, and
today's heatmap cell stayed empty. Now both step through UTC days, which is how
activity is keyed. New test `tests/progress-stats.test.ts` pins
`TZ=Europe/Paris`; it fails on `main` (expected 1, received 0) and passes on
the branch. Checked in the browser: before `dashboard-streak-before-375px.jpg`
(0 days), after `dashboard-streak-after.jpg` (1 day, "Mon 7 Dec · 1 min").

### Medium

**M1. 65 dependency advisories.** **Fixed** (`ce91207`). Mostly build and
lint tooling (`cross-spawn` critical is Windows-only through ESLint; `vite`,
`esbuild`, `postcss`, `nanoid`, `browserslist`, `tar`, `@babel/core`). The ones
that reached the running site were `seroval` (TanStack's SSR serializer), `zod`
3 and `@ai-sdk/provider-utils`. What changed:

- `bun update` within the existing ranges, then `bun.lock` regenerated so
  transitive packages moved too (React 19.3, TanStack Start 1.170, Vite 8.4,
  `ai` 6.0.343, Tailwind 4.3, Prettier 3.10, among others). That alone took it
  from 65 to 24.
- `zod` 3 → 4. Only the two AI routes use it, and their schemas needed no
  change; all 1,313 question ids still pass `z.string().uuid()`.
- Overrides: `sharp` ^0.35.6 and `tar` ^8.1.3. Both come in only through
  `kokoro-js` → `@huggingface/transformers` → `onnxruntime-node`/`sharp`, the
  Node path that this app never runs (Kokoro runs in the browser, and Bun doesn't
  run their install scripts). `tar` 8.1.4 is newer but less than a day old, so
  the release-age guard holds it back.

`bun audit` now reports no vulnerabilities (`bun-audit-after.txt`). Typecheck,
lint, tests and the build pass. In the browser, every route returns the same
status as before, a listening clip plays, the Progress charts render, and a
writing submission passes the new validation (locally it then stops at the
missing API key, as expected). Major upgrades are left for separate changes:
ESLint 10, TypeScript 7, recharts 3, lucide-react 1, `@vitejs/plugin-react` 6,
`eslint-plugin-react-hooks` 7, the Nitro RC.

**M2. Two lockfiles that disagree.** **Fixed** (`0db0f8a`). `package-lock.json`
was committed next to `bun.lock`, and 46 of 72 direct dependencies resolved to
different versions (for example `react` 19.2.7 vs 19.2.5, `ai` 6.0.323 vs
6.0.207). The npm path also skipped the 24-hour release-age guard in
`bunfig.toml`. `package-lock.json` is gone, `.gitignore` keeps npm, yarn and
pnpm lockfiles out, and `vercel.json` sets `installCommand` to
`bun install --frozen-lockfile`, so a deploy installs exactly what was tested.
`npm audit` needs a `package-lock.json`, so use `bun audit` from now on.

**M3. Lint failed on `main`.** **Fixed** (`93aaf23`, `c632318`). 688 errors:
687 Prettier formatting (mostly `src/lib/db-types.ts`, `src/routes/index.tsx`,
`src/routes/mentions-legales.tsx`), 90 of them in the git-ignored, generated
`public/kokoro-runtime/*.mjs`, plus one bare `a ? f() : g()` statement in
`meridian-hero.tsx`. ESLint now ignores `public/kokoro-runtime`, the ternary is
an `if/else`, and Prettier 3.8.3 (from `bun.lock`) formatted 9 files. Now 0
errors, 4 warnings (3 fast-refresh, 1 missing hook dependency in
`practice.grammar-vocab.tsx:200`), left as they are.

### Low

All fixed on the branch, except the two notes at the end of L8. The page
checks below were made on the production build at 375 px.

**L1. Contrast.** **Fixed** (`d2630a1`). Coral accent text on the dark teal
was 1.96:1 ("Start mock" on the dashboard card, 14 px) and 2.51:1 (active
label in the mobile tab bar, 10 px). A new `--accent-on-dark` colour
(oklch 0.8 0.12 58) brings them to 5.10:1 and 6.5:1. A contrast scan of
`/dashboard`, `/practice`, `/progress`, `/mock-exam`, `/practice/speaking` and
`/profile` now finds no failures (`/` and `/practice` already passed).

**L2. Small tap target.** **Fixed** (`d2630a1`). The dashboard's daily-goal
"Edit" button was 22×16 px; it is now 44×44 and has the accessible name "Edit
daily goal". Footer and in-text links (17 px tall) are inline text links,
which WCAG 2.5.8 exempts, so they are unchanged.

**L3. App pages all used the home page's title.** **Fixed** (`d2630a1`). Every
app page now has its own title ("Dashboard — CLOE Prep", "Listening practice —
CLOE Prep"…), so tabs and screen readers can tell pages apart (WCAG 2.4.2).
The title appears once the page loads in the browser. The server HTML of these
pages still carries the default title, because they are drawn in the browser
from localStorage, and they are disallowed in `robots.txt` anyway.

**L4. Fingerprinted audio was not cached long.** **Fixed** (`6efba6c`).
`/audio/*` (30 MB, 222 clips) is now served `max-age=31536000, immutable`;
every `audio_url` carries a `?v=` fingerprint that changes on re-record. I left
`/kokoro-runtime/*` on revalidation on purpose: its file names have no hash, so
a long cache could pair an old runtime with new worker code after an upgrade,
and revalidation already avoids re-downloading the 21.6 MB file. Check the
header on the Vercel preview: the local server doesn't apply `vercel.json`.

**L5. Dead code and unused dependencies.** **Fixed** (`7270b3e`, `4c4d568`).
31 unused dependencies are gone (56 → 25): 19 `@radix-ui/*` packages,
`react-hook-form`, `@hookform/resolvers`, `cmdk`, `date-fns`,
`embla-carousel-react`, `input-otp`, `react-day-picker`,
`react-resizable-panels`, `vaul`, `@tanstack/router-plugin` (TanStack Start
already brings it in) and `vite-tsconfig-paths`. Also removed:
`src/components/ui/{separator,sheet,tabs,toggle,tooltip}.tsx` and
`src/hooks/use-mobile.tsx`. `src/lib/db-types.ts` keeps only the row types the
browser store uses (536 → 366 lines, no Supabase internals), and `.gitignore`
no longer lists Supabase files. `use-entitlements` stays: it is the switch for
a future paid plan.

**L6. Readiness said "You're ready — consider booking the exam" after the
placement test alone.** **Fixed** (`a0194ae`). The meter now waits for 30
scored practice answers. Until then it stops at 90% and says "Your level looks
on target. Answer at least 30 practice questions (N so far) to confirm it
before booking the exam." Checked in the browser.

**L7. `npm run preview` didn't work.** **Fixed** (`4c4d568`). It now runs
`scripts/serve-vercel-output.mjs` (the server used for this audit). It serves
`.vercel/output` the way Vercel routes it, on port 4173 or `$PORT`. Checked:
all 22 routes give the expected status.

**L8. Small things.** **Fixed** (`4c4d568`): `vite-tsconfig-paths` replaced by
Vite's own `resolve.tsconfigPaths`; `package.json` renamed `cloe-prep-path`;
`sitemap.xml` has a `<lastmod>` for each page, taken from its last content
change. **Not changed:** the hero headline still fades in about 2 s after load
on mobile. That is a design choice; shorten the intro if LCP matters. The
`module.register()` warning during build comes from a dependency, not this
code.

**L9. Docs still described Supabase storage.** **Fixed** (`c69c98d`). `docs/kokoro-audio.md` mentioned "uploaded recordings", "storage
object URLs" and backing up "the database". It now says clips are files in
`public/audio/` restored through git.

## Housekeeping (done 8 December 2026)

- **Worktree `~/Documents/GitHub/wt-cloe-prep-path-audit`**: on
  `feat/csp-nonce` at `1d6af5b`, clean, in sync with its remote, and that
  branch is merged into `main`. It takes 368 MB (mostly `node_modules`). Safe to
  remove with `git worktree remove ../wt-cloe-prep-path-audit` from the main
  checkout.
- **New worktree from this audit**: `~/Documents/GitHub/wt-cloe-health-audit-2026-12-07`
  on `audit/health-2026-12-07`. Remove it after the branch is merged or dropped.
- **Local branches merged into `main`**: `feat/csp-nonce`, `fix/csp-a11y-audit`,
  `shared-shell`, `static-site`.
- **Remote branches merged into `main`** (10): `antony-addy-bar`,
  `content/free-during-launch`, `design/aa-bar-prominent`,
  `feat/canonical-identity-jsonld`, `feat/csp-nonce`, `feat/hero-meridian`,
  `fix/csp-a11y-audit`, `i18n/aa-bar-labels`, `logo-in-bar`, `static-site`.
- **Not merged**: `origin/codex/kokoro-browser-audio` (1 commit, 6 Nov). Its
  subject matches PR #15 (`e118c7b`), which was squash-merged and then
  changed, so it looks superseded, but its tree differs from `main`; check it
  before deleting.

**Done on 8 December:** both worktrees were removed (about 1.2 GB) and all
merged branches were deleted: 6 local and 13 on GitHub, including
`audit/health-2026-12-07` and `feat/browser-marking`. Before deleting, each
branch was checked to be either in `main` or the exact head of a merged PR.
`codex/kokoro-browser-audio` is the head of PR #15 (`830002e`), so it was
merged; its differences from `main` are later changes on `main`. Only
`main` remains, and the main checkout is up to date at `f658b1f`.

## Fixes made (branch `audit/health-2026-12-07`, PR #16)

1. `56bc94f` fix(progress): count today's practice in the streak in France (H2)
2. `93aaf23` chore(lint): skip the generated Kokoro runtime and fix a bare ternary (M3)
3. `c632318` style: run Prettier on files that failed the lint check (M3)
4. `c69c98d` docs(audio): drop the database and upload steps the static site no longer has (L9)
5. This report and its evidence folder.
6. `0db0f8a` chore(deps): use bun.lock only and install with Bun on Vercel (M2)
7. `ce91207` chore(deps): update dependencies and clear all audit advisories (M1)
8. `67db120` style: reformat for Prettier 3.10
9. `875cd75` fix(ai): stop the marking endpoints being an open OpenAI proxy (H1)
10. `d2630a1` fix(a11y): readable coral on dark teal, larger Edit target, page titles (L1–L3)
11. `6efba6c` perf(cache): keep fingerprinted listening audio for a year (L4)
12. `7270b3e` chore: remove unused packages, components and Supabase leftovers (L5)
13. `a0194ae` fix(progress): don't say "book the exam" on the placement test alone (L6)
14. `4c4d568` chore: working preview script, native tsconfig paths, sitemap dates (L5, L7, L8)

On the branch: typecheck passes, lint 0 errors, 20/20 tests, build passes,
`bun audit` is clean, and the main flows were rechecked in the browser.

## Follow-up, 8 December 2026

**OpenAI removed (PR #17, `f658b1f`).** Writing and speaking are now marked
in the learner's browser, free, and nothing is uploaded.

- Speaking recordings are transcribed on the device by Whisper
  (`onnx-community/whisper-base.en`, transformers.js, about 77 MB, cached
  after the first download), reusing Kokoro's self-hosted ONNX runtime.
  Later switched to `whisper-small.en` (PR #19, below).
- Both skills are marked by rule-based checks (`src/lib/auto-feedback.ts`):
  length, task keywords, email layout, paragraphs, linking words, sentences,
  vocabulary range, repetition, tone, common French-speaker mistakes, and for
  speaking also time, pace and hesitations. Learners get a checklist, a
  "checks passed" percentage and tips.
- What learners lose: no CEFR level from writing or speaking (attempts are
  saved at the task's level), no examiner-style comments or improved sample,
  and the mock exam's level now comes from its adaptive written part only.
- Removed: the OpenAI server function, `/api/speaking/evaluate`, the H1 guard
  and the `ai`, `@ai-sdk/openai-compatible` and `zod` packages. Privacy
  policy, terms, FAQ, pricing and refund copy updated (Hugging Face replaces
  OpenAI as a third party).
- Checks: typecheck, lint 0 errors, 28/28 tests, build.

**Vercel.** All four environment variables were deleted from the
cloe-prep-path project: `OPENAI_API_KEY` and the three left from Supabase
(`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
The project now has none, and none are needed. Revoke the OpenAI key in the
OpenAI account too if nothing else uses it.

**Tested on production (cloe.antonyaddy.com).**

- A full mock exam: 15 adaptive written items, then all three oral phases.
  The browser pane has no microphone, so a recorded clip from the site was
  fed in instead. Whisper downloaded (the security headers allow it), each
  phase was transcribed accurately, checked and saved, and the results page
  showed the level from Part 1 and Speaking as "checks passed".
- Answer shuffling: in the question bank the correct answer is listed first
  in 757 of 992 multiple-choice questions (76%), so shuffling matters. Every
  page that shows options shuffles them (mock exam, listening, reading,
  grammar, word bank; sentence reconstruction uses a scramble that never
  leaves the words in order). Choosing the first option every time in the
  mock exam scored 60% listening, 40% reading and 20% grammar, not 76%.
- The test data was cleared from the browser's local storage afterwards.
- This production test ran with `whisper-base.en`, before PR #19.

**Bigger speech model (PR #19, `21ec1a2`).** Speaking is now transcribed
with `onnx-community/whisper-small.en`, which is more accurate than
`whisper-base.en` and should cope better with French-accented English.

- Download: about 250 MB instead of 77 MB, once, then cached by the browser.
- Speed: a full 2.5-minute discussion answer took 89 s on a recent Mac (with
  the browser pane in the background), against under 5 s for a 30 s clip
  with the base model. The transcript was accurate (445 words, names,
  numbers and punctuation correct).
- The transcription timeout went from 5 to 10 minutes for slower phones, and
  the waiting message now says it can take a minute or two.
- Tested on a local production build; typecheck, lint 0 errors, 28/28 tests
  and the build pass, and the Vercel build passed before merging.
- If the download or the wait is too heavy on phones, the options are going
  back to `whisper-base.en` (one line in `src/lib/audio-config.ts`) or using
  the small model only on computers.

## Not covered

- Recording with a real microphone (the production test used a recorded clip).
- Whisper accuracy on French-accented speech; the test clip was a native
  British voice.
- `whisper-small.en` on a phone: the 250 MB download on mobile data and the
  transcription time on an older device.
- Browser Kokoro generation (model download): every listening item has a
  recorded clip, so the fallback was not triggered in the click-through; unit
  tests cover it.
