import PageHeading from "../components/PageHeading.jsx";
import AudioWorkspace from "../components/AudioWorkspace.tsx";
import TunerDisplay from "../components/TunerDisplay.tsx";
import GuideCard from "../components/GuideCard.jsx";
import AppIcon from "../components/AppIcon.jsx";
import { useSettings } from "../settings/SettingsContext.tsx";
import { REFERENCE_CHOICES } from "../settings/settingsStore.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function TunerView() {
  const { t } = useI18n();
  const [settings, updateSettings] = useSettings();
  const { instrument, referenceHz: referenceFrequency } = settings;
  const setInstrument = (value) => updateSettings({ instrument: value });
  const setReferenceFrequency = (value) => updateSettings({ referenceHz: value });

  return (
    <>
      <PageHeading
        eyebrow={t("eyebrow.practise")}
        title={t("tuner.title")}
        description={t("tuner.description")}
      />
      <div className="workspace-grid">
        <div>
          <div className="tool-settings">
            <div
              className="instrument-switch"
              role="group"
              aria-label={t("tuner.type")}
            >
              <button
                aria-pressed={instrument === "chromatic"}
                className={instrument === "chromatic" ? "selected" : undefined}
                onClick={() => setInstrument("chromatic")}
              >
                {t("tuner.chromatic")}
              </button>
              <button
                aria-pressed={instrument === "guitar"}
                className={instrument === "guitar" ? "selected" : undefined}
                onClick={() => setInstrument("guitar")}
              >
                {t("tuner.guitar")}
              </button>
            </div>
            <label className="reference-select">
              A₄
              <select
                value={referenceFrequency}
                onChange={(event) =>
                  setReferenceFrequency(Number(event.target.value))
                }
                aria-label={t("tuner.referenceAria")}
              >
                {REFERENCE_CHOICES.map((hz) => (
                  <option key={hz} value={hz}>
                    {hz} Hz
                  </option>
                ))}
              </select>
            </label>
          </div>
          <AudioWorkspace title={t("title.tuner")} practicePage="tuner">
            {(pitch) => (
              <TunerDisplay
                pitch={pitch}
                instrument={instrument}
                referenceFrequency={referenceFrequency}
              />
            )}
          </AudioWorkspace>
          <p className="under-card">
            <AppIcon name="info" size={15} />
            {t("tuner.under")}
          </p>
        </div>
        <GuideCard />
      </div>
    </>
  );
}
