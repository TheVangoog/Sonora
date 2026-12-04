import { Link } from "react-router";
import PageHeading from "../components/PageHeading.jsx";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function NotFoundView() {
  const { t } = useI18n();
  return (
    <>
      <PageHeading
        eyebrow="404"
        title={t("notFound.title")}
        description={t("notFound.description")}
      />
      <Link className="back-link" to="/tuner">
        {t("notFound.back")}
      </Link>
    </>
  );
}
