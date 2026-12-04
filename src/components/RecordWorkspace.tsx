import { useEffect, useRef, useState } from "react";
import AppIcon from "./AppIcon.jsx";
import { openTakeRecorder, RecordingCancelled, wait } from "../audio/takeRecorder.ts";
import type { TakeRecorder } from "../audio/takeRecorder.ts";
import { encodeWav } from "../audio/wav.ts";
import type { DecodedAudio } from "../audio/wav.ts";
import { measureSignal } from "../audio/signal.ts";
import { CHORD_LABELS, NO_CHORD_LABELS } from "../audio/datasetLabels.ts";
import { ChordDetector, CHORD_FRAME_SIZE } from "../audio/chords.ts";
import { singleNoteOf } from "../audio/liveChordTracker.ts";
import { ToneDetector, tunerFrameSize } from "../audio/pitch.ts";
import { frequencyToNote } from "../audio/notes.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";
import type { MessageKey } from "../i18n/messages.ts";

// Labelled WAV takes for the test bench (npm run eval).
const TAKE_SECONDS = 3;
const COUNTDOWN_SECONDS = 3;

type Phase = "ready" | "preparing" | "countdown" | "recording" | "done" | "error";

export default function RecordWorkspace() {
  const { t, errorText } = useI18n();
  const [label, setLabel] = useState("Am");
  const [phase, setPhase] = useState<Phase>("ready");
  const [countdown, setCountdown] = useState(0);
  const [take, setTake] = useState<DecodedAudio | null>(null);
  const [error, setError] = useState<string | null>(null);
  // How many takes are already saved per label (for the number in the file name).
  const [savedCounts, setSavedCounts] = useState<Record<string, number>>({});

  // Aborting it stops the countdown, the take and the microphone.
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);
  const busy = phase === "preparing" || phase === "countdown" || phase === "recording";

  // Microphone first, countdown second: the take starts exactly at "Play!".
  async function startTake() {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const { signal } = controller;
    setError(null);
    setTake(null);
    setPhase("preparing");
    let recorder: TakeRecorder | null = null;
    try {
      recorder = await openTakeRecorder(signal);
      setPhase("countdown");
      for (let s = COUNTDOWN_SECONDS; s > 0; s--) {
        setCountdown(s);
        await wait(1000, signal);
      }
      setPhase("recording");
      setTake(await recorder.record(TAKE_SECONDS, signal));
      setPhase("done");
    } catch (reason) {
      if (reason instanceof RecordingCancelled) return;
      setError(reason instanceof Error ? reason.message : String(reason));
      setPhase("error");
    } finally {
      recorder?.close();
      if (running.current === controller) running.current = null;
    }
  }

  function cancelTake() {
    running.current?.abort();
    running.current = null;
    setPhase("ready");
  }

  function saveTake() {
    if (!take) return;
    const number = (savedCounts[label] ?? 0) + 1;
    const fileName = `${label}__${String(number).padStart(2, "0")}.wav`;
    const blob = new Blob([encodeWav(take.samples, take.sampleRate)], {
      type: "audio/wav",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setSavedCounts({ ...savedCounts, [label]: number });
    setPhase("ready");
    setTake(null);
  }

  return (
    <section className="audio-workspace" aria-label={t("rec.workspace")}>
      <header className="workspace-header">
        <h2>
          <AppIcon name="mic" size={19} />
          {t("rec.title")}
        </h2>
      </header>
      <div className="record-body">
        <p className="record-step">{t("rec.what")}</p>
        <div className="record-labels" role="group" aria-label={t("rec.labelAria")}>
          {CHORD_LABELS.map((name) => (
            <LabelButton key={name} name={name} text={name} selected={label} onPick={setLabel} count={savedCounts[name]} />
          ))}
          {NO_CHORD_LABELS.map((item) => (
            <LabelButton key={item.label} name={item.label} text={t(`rec.${item.label}` as MessageKey)} selected={label} onPick={setLabel} count={savedCounts[item.label]} />
          ))}
        </div>

        <p className="record-step">{t("rec.record", { seconds: TAKE_SECONDS })}</p>
        <div className="audio-buttons">
          <button className="microphone-button" onClick={startTake} disabled={busy}>
            <AppIcon name="mic" size={18} />
            {phase === "preparing"
              ? t("rec.waiting")
              : phase === "countdown"
                ? t("rec.ready", { n: countdown })
                : phase === "recording"
                  ? t("rec.play")
                  : t("rec.recordLabel", { label })}
          </button>
          {busy && (
            <button className="demo-button" onClick={cancelTake}>
              {t("source.cancel")}
            </button>
          )}
        </div>
        {error && (
          <p className="audio-error" role="alert">
            {errorText(error)}
          </p>
        )}

        {take && <TakeReview take={take} label={label} onSave={saveTake} onRetry={startTake} />}
      </div>
    </section>
  );
}

function LabelButton({
  name,
  text,
  selected,
  onPick,
  count,
}: {
  name: string;
  text: string;
  selected: string;
  onPick: (name: string) => void;
  count?: number;
}) {
  return (
    <button
      aria-pressed={selected === name}
      className={selected === name ? "selected" : undefined}
      onClick={() => onPick(name)}
    >
      {text}
      {count ? <small> ·{count}</small> : null}
    </button>
  );
}

function TakeReview({
  take,
  label,
  onSave,
  onRetry,
}: {
  take: DecodedAudio;
  label: string;
  onSave: () => void;
  onRetry: () => void;
}) {
  const { t, num } = useI18n();
  const [heard, setHeard] = useState<string>("…");
  const level = measureSignal(take.samples);

  useEffect(() => {
    // Take a frame from the middle to skip the pick attack at the start.
    const start = Math.max(0, Math.floor(take.samples.length / 2 - CHORD_FRAME_SIZE / 2));
    const frame = take.samples.slice(start, start + CHORD_FRAME_SIZE);
    if (frame.length < CHORD_FRAME_SIZE) return setHeard(t("rec.tooShort"));
    const reading = new ChordDetector(CHORD_FRAME_SIZE).analyze(frame, take.sampleRate);
    const tone = new ToneDetector().analyze(frame.subarray(frame.length - tunerFrameSize(take.sampleRate)), take.sampleRate);
    const oneNote = singleNoteOf(reading, tone);
    const note = oneNote ? frequencyToNote(oneNote) : null;
    const best = reading.candidates[0];
    setHeard(
      reading.status === "detected"
        ? `${reading.chord.name} (${Math.round(reading.confidence * 100)}%)`
        : note
          ? t("rec.heardNote", { note: `${note.name}${note.octave}` })
          : best
            ? t("rec.heardUnsure", { name: best.template.name })
            : t("rec.heardNothing"),
    );
  }, [take, t]);

  return (
    <div className="take-review">
      <p className="record-step">{t("rec.check")}</p>
      <dl className="signal-stats">
        <div>
          <dt>{t("rec.level")}</dt>
          <dd>{Number.isFinite(level.dbfs) ? `${num(level.dbfs, 1)} dBFS` : "−∞"}</dd>
        </div>
        <div>
          <dt>{t("rec.peak")}</dt>
          <dd>{level.peak >= 0.99 ? t("rec.clipping") : num(level.peak, 2)}</dd>
        </div>
        <div>
          <dt>{t("rec.hears")}</dt>
          <dd>{heard}</dd>
        </div>
      </dl>
      <div className="audio-buttons">
        <button className="microphone-button" onClick={onSave}>
          {t("rec.save", { label })}
        </button>
        <button className="demo-button" onClick={onRetry}>
          {t("rec.again")}
        </button>
      </div>
    </div>
  );
}
