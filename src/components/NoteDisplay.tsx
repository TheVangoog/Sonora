import { frequencyToNote } from "../audio/notes.ts";
import type { PitchReading } from "../audio/pitch.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

const keys = [
  { name: "C", value: 0 },
  { name: "D", value: 2 },
  { name: "E", value: 4 },
  { name: "F", value: 5 },
  { name: "G", value: 7 },
  { name: "A", value: 9 },
  { name: "B", value: 11 },
];

export default function NoteDisplay({ pitch }: { pitch: PitchReading }) {
  const { t, num, spokenName } = useI18n();
  const note =
    pitch.status === "detected" ? frequencyToNote(pitch.frequency) : null;
  return (
    <div className="note-display">
      <span className="display-caption">{t("note.caption")}</span>
      <div
        className={`pitch-value ${note ? "has-note" : ""}`}
        aria-label={note ? t("note.aria", { note: note.label }) : t("noNoteYet")}
      >
        {note ? (
          <>
            {note.name}
            <sup>{note.octave}</sup>
          </>
        ) : (
          "—"
        )}
      </div>
      <div className="frequency-value">
        {pitch.status === "detected" ? num(pitch.frequency, 1) : "—"}{" "}
        <span>{t("measured")}</span>
      </div>
      <div
        className="piano"
        role="img"
        aria-label={
          note
            ? t("note.keyboardAria", { note: note.name, octave: note.octave })
            : t("note.keyboardNone")
        }
      >
        {keys.map((key, index) => (
          <div
            key={key.name}
            className={`piano-key ${note?.pitchClass === key.value ? "key-active" : ""}`}
          >
            <span>{key.name}</span>
            {![2, 6].includes(index) && (
              <i
                className={
                  note?.pitchClass === key.value + 1 ? "key-active" : undefined
                }
              />
            )}
          </div>
        ))}
      </div>
      <p className="waiting-label">
        {note
          ? t("note.spoken", { name: spokenName(note.pitchClass), octave: note.octave })
          : t(`pitch.${pitch.status}` as const)}
      </p>
      <p className="reference-label">{t("note.reference")}</p>
    </div>
  );
}
