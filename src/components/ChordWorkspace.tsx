import { useEffect, useState } from "react";
import AppIcon from "./AppIcon.jsx";
import SignalMonitor from "./SignalMonitor.tsx";
import AudioStatusBadge from "./AudioStatusBadge.tsx";
import AudioSourceControls from "./AudioSourceControls.tsx";
import ChordDisplay from "./ChordDisplay.tsx";
import { useAudioInput } from "../hooks/useAudioInput.ts";
import { usePracticeTracking } from "../stats/usePracticeTracking.ts";
import { chordTiming } from "../audio/chordTiming.ts";
import type { ChordTimingSummary } from "../audio/chordTiming.ts";
import { useChordDetection } from "../hooks/useChordDetection.ts";
import { useAiEngine } from "../hooks/useAiEngine.ts";
import type { AiStatus } from "../hooks/useAiEngine.ts";
import { CHORD_FRAME_SIZE } from "../audio/chords.ts";
import { useSettings } from "../settings/SettingsContext.tsx";
import {
  DEMO_CHORD_NAMES,
  demoChordFrequencies,
} from "../audio/demoChords.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";
import type { I18n } from "../i18n/LanguageContext.tsx";

// The AI needs the last 2 s; keep 3 s.
const HISTORY_SECONDS = 3;

export default function ChordWorkspace() {
  const i18n = useI18n();
  const { t, num } = i18n;
  const audio = useAudioInput(CHORD_FRAME_SIZE, HISTORY_SECONDS);
  const [settings, updateSettings] = useSettings();
  const useAi = settings.chordEngine === "ai";
  const allChords = settings.chordVocabulary === "extended";
  const setUseAi = (on: boolean) => updateSettings({ chordEngine: on ? "ai" : "dsp" });
  const setAllChords = (all: boolean) =>
    updateSettings({ chordVocabulary: all ? "extended" : "basic" });
  const ai = useAiEngine(useAi);
  const chordState = useChordDetection(
    audio.status === "running",
    audio.readFrame,
    audio.readHistory,
    ai.engine,
    allChords ? "extended" : "basic",
    ai.fail,
  );
  // Practice statistics (only when signed in, only from the microphone).
  const practice = usePracticeTracking(
    "chords",
    audio.status === "running" && audio.mode === "microphone",
    ai.engine ? "ai" : "dsp",
  );
  const shownName = chordState.shownChord?.name ?? null;
  useEffect(() => practice.showChord(shownName), [practice, shownName]);

  const [demoChord, setDemoChord] = useState("Am");
  const [demoLevel, setDemoLevel] = useState(0.3);
  const { setDemoTones } = audio;

  useEffect(() => {
    setDemoTones(demoChordFrequencies(demoChord), demoLevel);
  }, [setDemoTones, demoChord, demoLevel]);

  return (
    <section className="audio-workspace" aria-label={t("chord.workspace")}>
      <header className="workspace-header">
        <h2>
          <AppIcon name="chord" size={19} />
          {t("chord.workspace")}
        </h2>
        <AudioStatusBadge status={audio.status} mode={audio.mode} />
      </header>
      <div className="engine-row">
        <div className="instrument-switch" role="group" aria-label={t("chord.who")}>
          <button
            aria-pressed={!useAi}
            className={!useAi ? "selected" : undefined}
            onClick={() => setUseAi(false)}
          >
            {t("chord.algorithm")}
          </button>
          <button
            aria-pressed={useAi}
            className={useAi ? "selected" : undefined}
            onClick={() => (ai.status === "error" ? ai.retry() : setUseAi(true))}
          >
            {t("chord.ai")}
          </button>
        </div>
        <div className="instrument-switch" role="group" aria-label={t("chord.which")}>
          <button
            aria-pressed={!allChords}
            className={!allChords ? "selected" : undefined}
            onClick={() => setAllChords(false)}
          >
            {t("chord.basic")}
          </button>
          <button
            aria-pressed={allChords}
            className={allChords ? "selected" : undefined}
            onClick={() => setAllChords(true)}
          >
            {t("chord.all")}
          </button>
        </div>
        <p className="engine-note" role="status">
          {engineNote(useAi, ai.status, ai.error, i18n)}
        </p>
      </div>
      <div className="workspace-content">
        <ChordDisplay {...chordState} />
      </div>
      <ChordTimingLine running={audio.status === "running"} />
      <SignalMonitor
        running={audio.status === "running"}
        sampleRate={audio.sampleRate}
        readFrame={audio.readFrame}
        frameSize={CHORD_FRAME_SIZE}
      />
      <AudioSourceControls
        status={audio.status}
        mode={audio.mode}
        error={audio.error}
        start={audio.start}
        stop={audio.stop}
        demoLabel={t("source.testChord")}
        demoSettings={
          <div className="demo-settings">
            <p>{t("chord.demoTitle")}</p>
            <div
              className="demo-chords"
              role="group"
              aria-label={t("source.testChord")}
            >
              {DEMO_CHORD_NAMES.map((name) => (
                <button
                  key={name}
                  aria-pressed={demoChord === name}
                  className={demoChord === name ? "selected" : undefined}
                  onClick={() => setDemoChord(name)}
                >
                  {name}
                </button>
              ))}
            </div>
            <label>
              {t("chord.volume")} <output>{num(demoLevel, 2)}</output>
              <input
                type="range"
                min="0"
                max="0.8"
                step="0.01"
                value={demoLevel}
                onChange={(event) => setDemoLevel(Number(event.target.value))}
              />
            </label>
          </div>
        }
      />
    </section>
  );
}

function engineNote(useAi: boolean, status: AiStatus, error: string | null, { t }: I18n) {
  if (!useAi) return t("chord.engineDsp");
  if (status === "preparing") return t("chord.enginePreparing");
  if (status === "error") return t("chord.engineError", { error: aiErrorText(error ?? "", t) });
  return t("chord.engineAi");
}

// useAiEngine words its errors as "it could not start (…)" / "the analysis failed (…)".
function aiErrorText(error: string, t: I18n["t"]): string {
  const start = /^it could not start \((.*)\)$/s.exec(error);
  if (start) return t("chord.aiStartFailed", { reason: start[1] });
  const failed = /^the analysis failed \((.*)\)$/s.exec(error);
  if (failed) return t("chord.aiFailed", { reason: failed[1] });
  return error;
}

// Speed of the page, for the measurements on real devices (docs/MEASUREMENT-PROTOCOL.md).
function ChordTimingLine({ running }: { running: boolean }) {
  const { t } = useI18n();
  const [summary, setSummary] = useState<ChordTimingSummary | null>(null);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSummary(chordTiming.summary()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  if (!summary) return null;
  const ms = (value: number) => (Number.isFinite(value) ? `${Math.round(value)} ms` : "—");
  const load = summary.modelLoadMs.at(-1);
  return (
    <p className="engine-note" role="status">
      {t("chord.timing", {
        first: ms(summary.firstResult.median),
        median: ms(summary.reaction.median),
        p95: ms(summary.reaction.p95),
        n: summary.reaction.count,
        settled: ms(summary.settle.median),
      })}
      {load !== undefined && t("chord.timingAi", { load: ms(load) })}
    </p>
  );
}
