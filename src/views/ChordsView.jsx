import PageHeading from "../components/PageHeading.jsx";
import ChordWorkspace from "../components/ChordWorkspace.tsx";
import AppIcon from "../components/AppIcon.jsx";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function ChordsView() {
  const { t } = useI18n();
  return (
    <>
      <PageHeading
        eyebrow={t("eyebrow.practise")}
        title={t("chords.title")}
        description={t("chords.description")}
      />
      <div className="workspace-grid">
        <div>
          <ChordWorkspace />
          <p className="under-card">
            <AppIcon name="info" size={15} />
            {t("chords.under")}
          </p>
        </div>
        <section className="guide-card">
          <div className="guide-icon">
            <AppIcon name="chord" size={23} />
          </div>
          <h2>{t("chords.howItWorks")}</h2>
          <ol className="steps">
            <li>
              <span>1</span>
              <div>
                <strong>{t("chords.step1")}</strong>
                <p>{t("chords.step1Text")}</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>{t("chords.step2")}</strong>
                <p>{t("chords.step2Text")}</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>{t("chords.step3")}</strong>
                <p>{t("chords.step3Text")}</p>
              </div>
            </li>
          </ol>
          <div className="guide-note">
            <AppIcon name="info" size={17} />
            <p>{t("chords.guideNote")}</p>
          </div>
        </section>
      </div>
    </>
  );
}
