import { NOTE_NAMES } from "../audio/notes.ts";
import { MIN_TONE_LEVEL } from "../audio/chords.ts";
import { chordViewOf } from "../audio/chordView.ts";
import { MARGIN_DB } from "../audio/levelGate.ts";
import type { ChordState } from "../hooks/useChordDetection.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function ChordDisplay(state: ChordState) {
  const { t, chordName } = useI18n();
  const { reading, roomDbfs, analysisMs } = state;
  const view = chordViewOf(state);
  const chord = view.chord;
  const isHeld = view.kind === "held";
  const isGuess = view.kind === "guess";
  const chordTones = new Set(chord?.tones ?? []);
  const confidencePercent = Math.round(reading.confidence * 100);
  // The caption from chordViewOf is English; the page builds it in its own language.
  const caption =
    view.kind === "chord"
      ? chordName(view.chord)
      : view.kind === "note"
        ? t("chord.oneNote", { name: view.title })
        : view.kind === "guess"
          ? t("chord.probably", { name: chordName(view.chord) })
          : view.kind === "held"
            ? t("chord.last", { name: chordName(view.chord) })
            : t(`chordMsg.${reading.status}` as const);

  return (
    <div className="chord-display">
      <span className="display-caption">{t("chord.caption")}</span>

      <div
        className={`chord-value ${view.kind !== "none" ? "has-chord" : ""} ${isGuess || view.kind === "note" ? "is-guess" : ""} ${isHeld ? "is-held" : ""}`}
        aria-label={
          view.kind === "none"
            ? t("chord.none")
            : view.kind === "note"
              ? t("chord.noteAria", { name: view.title })
              : t(isHeld ? "chord.lastAria" : isGuess ? "chord.guessAria" : "chord.chordAria", { name: view.title })
        }
      >
        {view.title}
      </div>
      <p className="chord-name">{caption}</p>

      {chord && (
        <ul
          className={`chord-tones ${isGuess || isHeld ? "is-guess" : ""}`}
          aria-label={t("chord.tonesAria")}
        >
          {chord.tones.map((tone) => (
            <li key={tone}>
              <strong>{NOTE_NAMES[tone]}</strong>
            </li>
          ))}
        </ul>
      )}

      <ChromaBars chroma={reading.chroma} chordTones={chordTones} label={t("chord.chromaAria")} />

      <div className="chord-candidates" aria-label={t("chord.closestAria")}>
        {(view.kind === "note" ? [] : reading.candidates).map(({ template, score }) => (
          <div key={template.name} className="chord-candidate">
            <span>{template.name}</span>
            <i>
              <b style={{ width: `${Math.round(score * 100)}%` }} />
            </i>
            <output>{Math.round(score * 100)}%</output>
          </div>
        ))}
      </div>

      <p className="reference-label">
        {t("chord.match")}{" "}
        <strong>{reading.chroma ? `${confidencePercent}%` : "—"}</strong> ·{" "}
        {t("chord.room")}{" "}
        <strong>
          {roomDbfs === null ? t("chord.measuring") : `${roomDbfs.toFixed(0)} dBFS`}
        </strong>{" "}
        · {t("chord.above")}{" "}
        <strong>
          {roomDbfs === null
            ? "—"
            : `${(roomDbfs + MARGIN_DB).toFixed(0)} dBFS`}
        </strong>
        {analysisMs !== null && (
          <>
            {" "}
            · {t("chord.aiAnalysis")} <strong>{Math.round(analysisMs)} ms</strong>
          </>
        )}
      </p>
    </div>
  );
}

// The dashed line is MIN_TONE_LEVEL: every chord tone must reach it.
function ChromaBars({
  chroma,
  chordTones,
  label,
}: {
  chroma: number[] | null;
  chordTones: Set<number>;
  label: string;
}) {
  return (
    <div
      className="chroma-bars"
      role="img"
      aria-label={label}
    >
      <span
        className="chroma-threshold"
        style={{ bottom: `${MIN_TONE_LEVEL * 100}%` }}
      />
      {NOTE_NAMES.map((name, index) => (
        <div
          key={name}
          className={`chroma-bar ${chordTones.has(index) ? "is-chord-tone" : ""}`}
        >
          <i style={{ height: `${Math.round((chroma?.[index] ?? 0) * 100)}%` }} />
          <span>{name}</span>
        </div>
      ))}
    </div>
  );
}
