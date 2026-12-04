import { useState } from "react";
import { frequencyToNote, IN_TUNE_CENTS } from "../audio/notes.ts";
import type { PitchReading } from "../audio/pitch.ts";
import {
  GUITAR_STRINGS,
  nearestString,
  targetForString,
} from "../audio/guitarStrings.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";
import type { I18n } from "../i18n/LanguageContext.tsx";

type Props = {
  pitch: PitchReading;
  referenceFrequency?: number;
  instrument?: string;
};

type TuningTarget = {
  name: string; // "B"
  octave: number; // 3
  caption: string; // "B" or "String 2"
  targetFrequency: number;
  cents: number;
  stringNumber: number | null;
};

const octaveOf = (midi: number) => Math.floor(midi / 12) - 1;

export default function TunerDisplay({
  pitch,
  referenceFrequency = 440,
  instrument = "chromatic",
}: Props) {
  const i18n = useI18n();
  const { t, num, cents: centsText } = i18n;
  // "auto": the tuner picks the nearest string; a number: the player chose the string.
  const [chosenString, setChosenString] = useState<number | "auto">("auto");
  const isGuitar = instrument === "guitar";

  const target =
    pitch.status === "detected"
      ? findTarget(pitch.frequency, referenceFrequency, isGuitar, chosenString, i18n)
      : null;

  const cents = target ? Math.round(target.cents) : 0;
  const direction = !target
    ? null
    : Math.abs(target.cents) <= IN_TUNE_CENTS
      ? "in-tune"
      : target.cents < 0
        ? "flat"
        : "sharp";
  // The needle shows ±50 cents; beyond that it stops at the edge and shows “far”.
  const isFar = target !== null && Math.abs(target.cents) > 50;
  const needlePosition = 50 + Math.max(-50, Math.min(50, target?.cents ?? 0));
  const held = pitch.status === "detected" && pitch.held === true;

  return (
    <div className={`tuner-display ${held ? "is-held" : ""}`}>
      <span className="display-caption">
        {t(isGuitar ? "tunerDisplay.guitar" : "tunerDisplay.chromatic")}
      </span>
      <div
        className={`pitch-value ${target ? "has-note" : ""}`}
        aria-label={
          target ? t("tunerDisplay.targetAria", { note: `${target.name}${target.octave}` }) : t("noNoteYet")
        }
      >
        {target ? (
          <>
            {target.name}
            <sup>{target.octave}</sup>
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
        className="tuning-scale"
        role="img"
        aria-label={
          target
            ? t("tunerDisplay.scaleAria", { cents: centsText(cents), note: `${target.name}${target.octave}` })
            : t("tunerDisplay.scaleNone")
        }
      >
        <div className="scale-center" />
        <div className="scale-ticks">
          {Array.from({ length: 41 }, (_, index) => (
            <i key={index} className={index % 10 === 0 ? "major" : undefined} />
          ))}
        </div>
        {target && (
          <div
            className={`tuning-needle ${direction} ${isFar ? "is-far" : ""}`}
            style={{ left: `${needlePosition}%` }}
          />
        )}
        <div className="scale-labels">
          <span>−50</span>
          <span>−25</span>
          <span className="zero-label">0</span>
          <span>+25</span>
          <span>+50</span>
        </div>
      </div>
      <div className="scale-description">
        <span>{t("tunerDisplay.flat")}</span>
        <span>{target ? `${cents > 0 ? "+" : ""}${centsText(cents)}` : t("tunerDisplay.cents")}</span>
        <span>{t("tunerDisplay.sharp")}</span>
      </div>
      <p
        className={`waiting-label ${direction === "in-tune" ? "in-tune-text" : ""}`}
      >
        {target
          ? `${target.caption} · ${instruction(direction, isGuitar, isFar, t)}`
          : t(`pitch.${pitch.status}` as const)}
      </p>
      <p className="reference-label">
        {t("tunerDisplay.reference")} <strong>A₄ = {referenceFrequency} Hz</strong>
        {target && <> · {t("tunerDisplay.target")} {num(target.targetFrequency, 2)} Hz</>}
      </p>
      {isGuitar && (
        <div
          className="guitar-strings"
          role="group"
          aria-label={t("tunerDisplay.whichString")}
        >
          <button
            aria-pressed={chosenString === "auto"}
            className={chosenString === "auto" ? "string-chosen" : undefined}
            onClick={() => setChosenString("auto")}
          >
            {t("tunerDisplay.auto")}
          </button>
          {GUITAR_STRINGS.map((string) => (
            <button
              key={string.number}
              aria-pressed={chosenString === string.number}
              aria-label={t("tunerDisplay.stringAria", { number: string.number, label: string.label })}
              className={[
                chosenString === string.number ? "string-chosen" : "",
                target?.stringNumber === string.number ? "string-active" : "",
              ].join(" ")}
              onClick={() => setChosenString(string.number)}
            >
              <small>{string.number}</small>
              {string.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function findTarget(
  frequency: number,
  referenceA4: number,
  isGuitar: boolean,
  chosenString: number | "auto",
  { t, spokenName }: I18n,
): TuningTarget | null {
  if (!isGuitar) {
    const note = frequencyToNote(frequency, referenceA4);
    if (!note) return null;
    return {
      name: note.name,
      octave: note.octave,
      caption: spokenName(note.pitchClass),
      targetFrequency: note.targetFrequency,
      cents: note.cents,
      stringNumber: null,
    };
  }

  const picked = GUITAR_STRINGS.find((s) => s.number === chosenString);
  const found = picked
    ? targetForString(frequency, picked, referenceA4)
    : nearestString(frequency, referenceA4);
  return {
    name: found.string.name,
    octave: octaveOf(found.string.midi),
    caption: t("tunerDisplay.string", { number: found.string.number }),
    targetFrequency: found.targetFrequency,
    cents: found.cents,
    stringNumber: found.string.number,
  };
}

function instruction(
  direction: string | null,
  isGuitar: boolean,
  isFar: boolean,
  t: I18n["t"],
): string {
  if (direction === "in-tune") return t("tunerDisplay.inTune");
  const far = isFar ? t("tunerDisplay.far") : "";
  if (isGuitar) {
    return t(direction === "flat" ? "tunerDisplay.tighten" : "tunerDisplay.loosen", { far });
  }
  return t(direction === "flat" ? "tunerDisplay.raise" : "tunerDisplay.lower");
}
