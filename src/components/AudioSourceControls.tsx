import { useId } from "react";
import type { ReactNode } from "react";
import AppIcon from "./AppIcon.jsx";
import type { AudioMode, InputStatus } from "../audio/AudioInput.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

// Shared by the tuner and chord pages; page-specific demo controls come via demoSettings.
type Props = {
  status: InputStatus;
  mode: AudioMode | null;
  error: string | null;
  start: (mode: AudioMode) => void;
  stop: () => void;
  demoLabel?: string;
  demoSettings?: ReactNode;
};

export default function AudioSourceControls({
  status,
  mode,
  error,
  start,
  stop,
  demoLabel,
  demoSettings,
}: Props) {
  const { t, errorText } = useI18n();
  const hintId = useId();
  const active = ["starting", "running", "paused"].includes(status);

  return (
    <div className="audio-controls">
      <div className="audio-buttons">
        {active ? (
          <button className="stop-button" onClick={stop}>
            {t(status === "starting" ? "source.cancel" : "source.stop")}
          </button>
        ) : (
          <>
            <button
              className="microphone-button"
              onClick={() => start("microphone")}
              aria-describedby={hintId}
            >
              <AppIcon name="mic" size={18} />
              {t("source.microphone")}
            </button>
            <button className="demo-button" onClick={() => start("demo")}>
              {demoLabel ?? t("source.testSignal")}
            </button>
          </>
        )}
      </div>
      <p id={hintId}>
        {t(
          status === "starting"
            ? "source.hintStarting"
            : status === "paused"
              ? "source.hintPaused"
              : "source.hint",
        )}
      </p>
      {error && (
        <p className="audio-error" role="alert">
          {errorText(error)}
        </p>
      )}
      {mode === "demo" && active && demoSettings}
    </div>
  );
}
