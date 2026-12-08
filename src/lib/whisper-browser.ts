/**
 * Speech to text in the learner's browser with Whisper (transformers.js).
 * The recording never leaves the device; the model (about 250 MB) is
 * downloaded from Hugging Face on first use and then cached by the browser.
 */
import { checkSpeaking, type Level, type Marked } from "./auto-feedback";

const SAMPLE_RATE = 16_000;

let worker: Worker | undefined;
let nextId = 0;
let queue: Promise<unknown> = Promise.resolve();

/** Decodes a recording to 16 kHz mono samples, as Whisper expects. */
async function decode(blob: Blob): Promise<Float32Array> {
  const Ctx =
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) throw new Error("This browser can't read audio recordings.");
  const ctx = new Ctx({ sampleRate: SAMPLE_RATE });
  try {
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    // Copied, so the samples can be handed over to the worker.
    if (buffer.numberOfChannels === 1) return new Float32Array(buffer.getChannelData(0));
    const a = buffer.getChannelData(0);
    const b = buffer.getChannelData(1);
    const mono = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) mono[i] = (a[i] + b[i]) / 2;
    return mono;
  } finally {
    void ctx.close();
  }
}

/** Transcribes a recording. One transcription at a time. */
export async function transcribeRecording(
  blob: Blob,
  progress?: (message: string) => void,
): Promise<{ text: string; seconds: number }> {
  const run = async () => {
    if (typeof Worker === "undefined" || typeof WebAssembly === "undefined")
      throw new Error("Transcription needs a browser with WebAssembly support.");
    progress?.("Reading your recording…");
    const audio = await decode(blob);
    const seconds = audio.length / SAMPLE_RATE;
    worker ??= new Worker(new URL("../workers/whisper.worker.ts", import.meta.url), {
      type: "module",
    });
    const activeWorker = worker;
    const id = ++nextId;
    const text = await new Promise<string>((resolve, reject) => {
      const finish = (error?: Error, value?: string) => {
        clearTimeout(timer);
        activeWorker.onmessage = activeWorker.onerror = activeWorker.onmessageerror = null;
        if (error) {
          activeWorker.terminate();
          worker = undefined;
          reject(error);
        } else resolve(value ?? "");
      };
      const timer = setTimeout(
        () => finish(new Error("Transcription took too long. Please try again.")),
        // whisper-small takes about 90 s for a 2.5-minute answer on a recent
        // laptop; slower phones can take several times longer.
        600_000,
      );
      activeWorker.onmessage = (event) => {
        if (event.data.id !== id) return;
        if (event.data.type === "progress") progress?.(event.data.message);
        else if (event.data.type === "complete") finish(undefined, event.data.text);
        else finish(new Error(event.data.message));
      };
      activeWorker.onerror = activeWorker.onmessageerror = () =>
        finish(new Error("Couldn't start transcription. Refresh and try again."));
      activeWorker.postMessage({ id, audio }, [audio.buffer]);
    });
    return { text, seconds };
  };
  const pending = queue.then(run, run);
  queue = pending.catch(() => {});
  return pending;
}

/** Transcribes a speaking answer on the device and runs the automatic checks. */
export async function markRecording(
  blob: Blob,
  task: { prompt_text: string; cefr_level: Level },
  targetSeconds: number,
  progress?: (message: string) => void,
): Promise<Marked & { transcript: string }> {
  const { text, seconds } = await transcribeRecording(blob, progress);
  return {
    transcript: text,
    ...checkSpeaking(text, task, { spoken: seconds, target: targetSeconds }),
  };
}
