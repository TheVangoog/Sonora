import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import AppHeader from "./components/AppHeader.jsx";
import AppRoutes from "./router/index.jsx";
import { useI18n } from "./i18n/LanguageContext.tsx";

const titles = {
  "/": "title.tuner",
  "/tuner": "title.tuner",
  "/notes": "title.notes",
  "/chords": "title.chords",
  "/record": "title.record",
  "/account": "title.account",
};

export default function App() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const mainRef = useRef(null);
  const title = t(titles[pathname] ?? "title.notFound");

  useEffect(() => {
    document.title = `Sonora — ${title}`;
  }, [title]);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  function skipToContent(event) {
    // Do not change the hash: the router uses it.
    event.preventDefault();
    mainRef.current?.focus();
    mainRef.current?.scrollIntoView();
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToContent}>
        {t("app.skip")}
      </a>
      <AppHeader />
      <main
        id="main-content"
        className="page-container"
        tabIndex={-1}
        ref={mainRef}
      >
        <AppRoutes />
      </main>
      <footer className="app-footer page-container">
        <span>{t("app.motto")}</span>
        <span>
          {t("app.aiModel")}{" "}
          <a href="https://github.com/spotify/basic-pitch" target="_blank" rel="noreferrer">
            Basic Pitch by Spotify
          </a>{" "}
          (Apache 2.0)
        </span>
        <span className="footer-version">
          <span className="status-dot" /> Sonora{" "}
          <span className="version" title={`Build ${__SONORA_COMMIT__}`}>
            v0.1 · {__SONORA_COMMIT__}
          </span>
        </span>
      </footer>
    </>
  );
}
