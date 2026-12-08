# cloe-prep-path

CLOE Prep: practice for the CLOE English certification. TanStack Start (React) on Vercel.

## No database, no sign-in (November 2026)

The site used to run on a Supabase project that Lovable set up. That project disappeared in November 2026 (its address stopped resolving), which broke sign-in and the whole practice area. It was rebuilt without a backend rather than restored:

- **Content** (`src/data/questions.json`, `src/data/passages.json`) was recovered from the old Supabase migrations and ships with the site. Edit these files to change content. They are loaded on first use.
- **Learner data** (profile, attempts, sessions, badges) is kept in the learner's own browser (localStorage). There are no accounts: each browser is one learner. Learners were already anonymous before (silent anonymous sign-in), so nothing user-facing was lost.
- **`src/lib/local-db.ts`** provides `db`, which mimics the small part of the Supabase client the pages used (`db.from(table).select().eq()…`, `db.auth.getUser()`). Use it for all data. It returns whole rows and ignores column lists; joins (`questions(context_tag)`) aren't supported, so join in the page.
- Don't add a database, sign-in or other runtime backend back without asking.

## Audio

Listening audio is recorded ahead of time with Kokoro (free, runs locally), British voices, into `public/audio/q-<id>.mp3` and `public/audio/passage-<id>.mp3`. `npm run audio` (after a one-off `npm run audio:setup`, which needs `brew install uv ffmpeg espeak-ng`) records what's new or changed and writes each item's `audio_url` (with a `?v=` fingerprint) into the JSON. Edit listening text, then re-run it.

## Writing and speaking feedback (in the browser, free)

There is no AI service and no API key. Writing and speaking answers are marked in the learner's browser:

- **Speaking** recordings are transcribed on the device by Whisper (`onnx-community/whisper-small.en`, transformers.js) in `src/workers/whisper.worker.ts`, driven by `src/lib/whisper-browser.ts`. The model (about 250 MB) downloads from Hugging Face on first use and is then cached; the recording is never uploaded. It reuses Kokoro's self-hosted ONNX runtime in `public/kokoro-runtime/`, so keep `@huggingface/transformers` at the version kokoro-js uses.
- **Marking** is rule-based checks in `src/lib/auto-feedback.ts` (length, task keywords, email layout, paragraphs, linking words, sentences, vocabulary range, repetition, tone, common French-speaker mistakes; for speaking also time, pace and hesitations). It gives a checklist, a "checks passed" percentage and tips. It does not estimate a CEFR level: the attempt is saved at the task's level (`src/lib/attempts.ts`), and the mock exam's level comes from its adaptive written part only. Add mistakes to `COMMON_ERRORS` and cover new checks in `tests/auto-feedback.test.ts`.
- Kokoro is text-to-speech only; it can't transcribe or mark.

## Commands

- `npm run dev`, `npm run build`, `npm run lint`, `npm run test`
- `npm run preview` serves the last production build on port 4173 (`vite preview` can't: the Nitro build writes `.vercel/output`)
- `npm run audio:setup` once, then `npm run audio` to record listening audio
