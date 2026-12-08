import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import { WHISPER_MODEL } from "../lib/audio-config";

// Same self-hosted ONNX runtime as Kokoro (see scripts/prepare-kokoro.mjs).
if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = "/kokoro-runtime/";
let model: Promise<AutomaticSpeechRecognitionPipeline> | undefined;

// `pipeline`'s overloads are too heavy for TypeScript here; this is the one we use.
const loadAsr = pipeline as unknown as (
  task: "automatic-speech-recognition",
  model: string,
  options: object,
) => Promise<AutomaticSpeechRecognitionPipeline>;

self.onmessage = async (event: MessageEvent<{ id: number; audio: Float32Array }>) => {
  const { id, audio } = event.data;
  const progress = (message: string) => self.postMessage({ id, type: "progress", message });
  try {
    progress(
      "Loading the speech-recognition model. The first use needs a download; later uses reuse the cache.",
    );
    model ??= loadAsr("automatic-speech-recognition", WHISPER_MODEL, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (status: { status: string; progress?: number }) => {
        if (status.status === "progress" && status.progress != null)
          progress(`Downloading speech-recognition model: ${Math.round(status.progress)}%`);
      },
    }).catch((error) => {
      model = undefined;
      throw error;
    });
    const asr = await model;
    progress("Transcribing your answer on this device. This can take a minute or two…");
    const result = await asr(audio, { chunk_length_s: 30, stride_length_s: 5 });
    const raw = Array.isArray(result) ? result.map((r) => r.text).join(" ") : result.text;
    // Whisper marks silence and noises as [BLANK_AUDIO], (coughs)…: not speech.
    const text = raw
      .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    self.postMessage({ id, type: "complete", text });
  } catch (error) {
    console.error("Whisper transcription failed", error);
    const detail = import.meta.env.DEV && error instanceof Error ? ` (${error.message})` : "";
    self.postMessage({
      id,
      type: "error",
      message:
        "Couldn't transcribe your recording on this device. Check your connection and try again." +
        detail,
    });
  }
};
