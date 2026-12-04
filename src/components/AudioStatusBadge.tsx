import type { AudioMode, InputStatus } from "../audio/AudioInput.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

type Props = { status: InputStatus; mode: AudioMode | null };

export default function AudioStatusBadge({ status, mode }: Props) {
  const { t } = useI18n();
  const labels = {
    idle: t("status.idle"),
    starting: t("status.starting"),
    running: t(mode === "demo" ? "status.testSignal" : "status.microphone"),
    paused: t("status.paused"),
    error: t("status.error"),
  };

  return (
    <span
      className={`status-badge ${status === "running" ? "is-live" : ""}`}
      role="status"
    >
      <span className="status-dot" />
      {labels[status]}
    </span>
  );
}
