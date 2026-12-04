import PageHeading from "../components/PageHeading.jsx";
import RecordWorkspace from "../components/RecordWorkspace.tsx";
import AppIcon from "../components/AppIcon.jsx";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function RecordView() {
  const { t } = useI18n();
  return (
    <>
      <PageHeading
        eyebrow={t("eyebrow.research")}
        title={t("record.title")}
        description={t("record.description")}
      />
      <div className="workspace-grid">
        <div>
          <RecordWorkspace />
          <p className="under-card">
            <AppIcon name="info" size={15} />
            {t("record.under")}
          </p>
        </div>
        <section className="guide-card">
          <div className="guide-icon">
            <AppIcon name="headphones" size={23} />
          </div>
          <h2>{t("record.howTo")}</h2>
          <ol className="steps">
            <li>
              <span>1</span>
              <div>
                <strong>{t("record.step1")}</strong>
                <p>{t("record.step1Text")}</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>{t("record.step2")}</strong>
                <p>{t("record.step2Text")}</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>{t("record.step3")}</strong>
                <p>{t("record.step3Text")}</p>
              </div>
            </li>
          </ol>
          <div className="guide-note">
            <AppIcon name="info" size={17} />
            <p>{t("record.guideNote")}</p>
          </div>
        </section>
      </div>
    </>
  );
}
