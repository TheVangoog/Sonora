import AppIcon from "./AppIcon.jsx";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function GuideCard({ mode = "tuner" }) {
  const { t } = useI18n();
  return (
    <section className="guide-card">
      <div className="guide-icon">
        <AppIcon name="headphones" size={23} />
      </div>
      <h2>{t("guide.title")}</h2>
      <p>{t("guide.intro")}</p>
      <ol className="steps">
        <li>
          <span>1</span>
          <div>
            <strong>{t("guide.step1")}</strong>
            <p>{t("guide.step1Text")}</p>
          </div>
        </li>
        <li>
          <span>2</span>
          <div>
            <strong>{t("guide.step2")}</strong>
            <p>{t("guide.step2Text")}</p>
          </div>
        </li>
        <li>
          <span>3</span>
          <div>
            <strong>{t("guide.step3")}</strong>
            <p>{t(mode === "tuner" ? "guide.step3Tuner" : "guide.step3Notes")}</p>
          </div>
        </li>
      </ol>
      <div className="guide-note">
        <AppIcon name="info" size={17} />
        <p>{t("guide.note")}</p>
      </div>
    </section>
  );
}
