import PageHeading from "../components/PageHeading.jsx";
import AudioWorkspace from "../components/AudioWorkspace.tsx";
import NoteDisplay from "../components/NoteDisplay.tsx";
import GuideCard from "../components/GuideCard.jsx";
import AppIcon from "../components/AppIcon.jsx";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function NotesView() {
  const { t } = useI18n();
  return (
    <>
      <PageHeading
        eyebrow={t("eyebrow.practise")}
        title={t("notes.title")}
        description={t("notes.description")}
      />
      <div className="workspace-grid">
        <div>
          <div className="tool-settings">
            <span className="mode-label">
              <AppIcon name="note" size={17} />
              {t("notes.oneAtATime")}
            </span>
            <span className="mode-caption">C · D · E · F · G · A · B</span>
          </div>
          <AudioWorkspace title={t("title.notes")} icon="note" practicePage="notes">
            {(pitch) => <NoteDisplay pitch={pitch} />}
          </AudioWorkspace>
          <p className="under-card">
            <AppIcon name="info" size={15} />
            {t("notes.under")}
          </p>
        </div>
        <GuideCard mode="notes" />
      </div>
    </>
  );
}
