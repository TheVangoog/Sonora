import { Link, NavLink } from "react-router";
import AppIcon from "./AppIcon.jsx";
import { useI18n } from "../i18n/LanguageContext.tsx";

const LANGUAGES = [
  { id: "sk", label: "SK" },
  { id: "en", label: "EN" },
];

export default function AppHeader() {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="app-header">
      <div className="header-inner page-container">
        <Link to="/tuner" className="brand" aria-label={t("nav.home")}>
          <span className="brand-mark">
            <AppIcon name="wave" size={23} />
          </span>
          sonora<span className="brand-period">.</span>
        </Link>
        <nav className="main-nav" aria-label={t("nav.main")}>
          <NavLink to="/tuner">
            <AppIcon name="tune" size={18} />
            {t("nav.tuner")}
          </NavLink>
          <NavLink to="/notes">
            <AppIcon name="note" size={18} />
            {t("nav.notes")}
          </NavLink>
          <NavLink to="/chords">
            <AppIcon name="chord" size={18} />
            {t("nav.chords")}
          </NavLink>
          <NavLink to="/record">
            <AppIcon name="mic" size={18} />
            {t("nav.record")}
          </NavLink>
          <NavLink to="/account">
            <AppIcon name="user" size={18} />
            {t("nav.account")}
          </NavLink>
        </nav>
        <span className="header-caption">{t("nav.caption")}</span>
        <div className="instrument-switch language-switch" role="group" aria-label={t("nav.language")}>
          {LANGUAGES.map(({ id, label }) => (
            <button
              key={id}
              lang={id}
              aria-pressed={lang === id}
              className={lang === id ? "selected" : undefined}
              onClick={() => setLang(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
