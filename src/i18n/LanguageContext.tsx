import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { NOTE_NAMES } from "../audio/notes.ts";
import type { ChordTemplate } from "../audio/chordTemplates.ts";
import { CHORD_QUALITY_SK, en, ERRORS_SK, sk, SPOKEN_NAMES } from "./messages.ts";
import type { MessageKey } from "./messages.ts";

// Page language: English or Slovak. Chosen with the switch in the header and kept in
// localStorage; the first visit follows the browser (Slovak or Czech → Slovak).
export type Lang = "en" | "sk";
const STORAGE_KEY = "sonora.lang";

function firstLanguage(): Lang {
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "sk") return saved;
  } catch {
    // blocked storage: fall through to the browser language
  }
  const wanted = globalThis.navigator?.languages ?? [globalThis.navigator?.language ?? "en"];
  return wanted.some((code) => /^(sk|cs)\b/i.test(code)) ? "sk" : "en";
}

export type I18n = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** The text for `key`, with `{name}` replaced by vars.name. */
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  /** A number with `digits` decimals; Slovak uses a decimal comma. */
  num: (value: number, digits: number) => string;
  /** "12 cents" / "12 centov" (Slovak plural forms). */
  cents: (value: number) => string;
  spokenName: (pitchClass: number) => string;
  chordName: (template: ChordTemplate) => string;
  /** An error from the audio code or the server, in the page language. */
  errorText: (message: string) => string;
};

function makeI18n(lang: Lang, setLang: (lang: Lang) => void): I18n {
  const table = lang === "sk" ? sk : en;
  const num = (value: number, digits: number) => {
    const text = value.toFixed(digits);
    return lang === "sk" ? text.replace(".", ",") : text;
  };
  return {
    lang,
    setLang,
    t: (key, vars) =>
      table[key].replace(/\{(\w+)\}/g, (match, name: string) => (vars && name in vars ? String(vars[name]) : match)),
    num,
    cents: (value) => {
      if (lang === "en") return `${value} cents`;
      const n = Math.abs(value);
      return `${value} ${n === 1 ? "cent" : n >= 2 && n <= 4 ? "centy" : "centov"}`;
    },
    spokenName: (pitchClass) => SPOKEN_NAMES[lang][pitchClass],
    chordName: (template) =>
      lang === "en" ? template.fullName : `${NOTE_NAMES[template.root]} ${CHORD_QUALITY_SK[template.quality]}`,
    errorText: (message) => (lang === "sk" ? ERRORS_SK[message] ?? message : message),
  };
}

const LanguageContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(firstLanguage);
  const i18n = useMemo(
    () =>
      makeI18n(lang, (next) => {
        setLangState(next);
        try {
          globalThis.localStorage?.setItem(STORAGE_KEY, next);
        } catch {
          // the choice then lasts only for this visit
        }
      }),
    [lang],
  );
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <LanguageContext.Provider value={i18n}>{children}</LanguageContext.Provider>;
}

export function useI18n(): I18n {
  const i18n = useContext(LanguageContext);
  if (!i18n) throw new Error("useI18n() needs a <LanguageProvider> above it.");
  return i18n;
}
