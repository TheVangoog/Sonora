import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import PageHeading from "../components/PageHeading.jsx";
import AppIcon from "../components/AppIcon.jsx";
import { useAccount } from "../account/AccountContext.tsx";
import { api } from "../api/client.ts";
import type { PracticeSummary } from "../stats/practice.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

export default function AccountView() {
  const account = useAccount();
  const { t } = useI18n();
  return (
    <>
      <PageHeading
        eyebrow={t("eyebrow.yourPractice")}
        title={t(account.email ? "account.yourProgress" : "account.keepProgress")}
        description={t("account.description")}
      />
      <section className="audio-workspace account-panel" aria-label={t("account.aria")}>
        {!account.checked ? (
          <p className="engine-note">{t("account.checking")}</p>
        ) : account.email ? (
          <SignedIn email={account.email} onLogout={account.logout} />
        ) : (
          <SignInForm />
        )}
      </section>
    </>
  );
}

function SignInForm() {
  const { login, register } = useAccount();
  const { t, errorText } = useI18n();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await (mode === "login" ? login : register)(email, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <div className="instrument-switch" role="group" aria-label={t("account.modeAria")}>
        <button type="button" aria-pressed={mode === "login"} className={mode === "login" ? "selected" : undefined} onClick={() => setMode("login")}>
          {t("account.signIn")}
        </button>
        <button type="button" aria-pressed={mode === "register"} className={mode === "register" ? "selected" : undefined} onClick={() => setMode("register")}>
          {t("account.create")}
        </button>
      </div>
      <label>
        {t("account.email")}
        <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        {t("account.password")} {mode === "register" && <small>{t("account.passwordHint")}</small>}
        <input
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={mode === "register" ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {error && (
        <p className="audio-error" role="alert">
          {errorText(error)}
        </p>
      )}
      <button className="microphone-button" type="submit" disabled={busy}>
        <AppIcon name="user" size={18} />
        {t(busy ? "account.busy" : mode === "login" ? "account.signIn" : "account.create")}
      </button>
    </form>
  );
}

function SignedIn({ email, onLogout }: { email: string; onLogout: () => Promise<void> }) {
  const { t, errorText } = useI18n();
  const [days, setDays] = useState(7);
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<PracticeSummary>("GET", `/stats/summary?days=${days}`)
      .then((s) => current && setSummary(s))
      .catch((reason) => current && setError(reason.message));
    return () => void (current = false);
  }, [days]);

  return (
    <div className="account-signed-in">
      <p>
        {t("account.signedInAs")} <strong>{email}</strong>{t("account.saved")}{" "}
        <button className="demo-button" onClick={() => void onLogout()}>
          {t("account.signOut")}
        </button>
      </p>
      <div className="instrument-switch" role="group" aria-label={t("account.period")}>
        {[7, 30].map((d) => (
          <button key={d} aria-pressed={days === d} className={days === d ? "selected" : undefined} onClick={() => setDays(d)}>
            {t("account.days", { n: d })}
          </button>
        ))}
      </div>
      {error && <p className="audio-error" role="alert">{errorText(error)}</p>}
      {summary && <Summary summary={summary} />}
    </div>
  );
}

function Summary({ summary }: { summary: PracticeSummary }) {
  const { t, lang, cents } = useI18n();
  const total = summary.minutes.tuner + summary.minutes.notes + summary.minutes.chords;
  const busiest = Math.max(1, ...summary.minutesPerDay.map((d) => d.minutes));
  const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)} %`);
  if (!summary.sessions) {
    return <p className="engine-note">{t("account.noPractice", { n: summary.days })}</p>;
  }
  return (
    <>
      <dl className="signal-stats">
        <div><dt>{t("account.practice")}</dt><dd>{t("account.minutes", { n: Math.round(total) })}</dd></div>
        <div><dt>{t("account.sessions")}</dt><dd>{summary.sessions}</dd></div>
        <div><dt>{t("account.inTune")}</dt><dd>{pct(summary.inTuneShare)}</dd></div>
        <div><dt>{t("account.meanDistance")}</dt><dd>{summary.meanAbsCents === null ? "—" : cents(summary.meanAbsCents)}</dd></div>
        <div><dt>{t("account.chords")}</dt><dd>{t("account.chordsValue", { dsp: summary.chordsShown.dsp, ai: summary.chordsShown.ai })}</dd></div>
      </dl>
      <p className="record-step">{t("account.perDay")}</p>
      <ol className="practice-days" aria-label={t("account.perDayAria")}>
        {summary.minutesPerDay.map((d) => (
          <li key={d.day} title={`${d.day}: ${d.minutes} min`}>
            <span className="practice-bar" style={{ height: `${(100 * d.minutes) / busiest}%` }} />
            <small>{summary.days <= 7 ? new Date(d.day).toLocaleDateString(lang, { weekday: "short" }) : d.day.slice(8)}</small>
          </li>
        ))}
      </ol>
      <p className="engine-note">
        {t("account.split", {
          tuner: Math.round(summary.minutes.tuner),
          notes: Math.round(summary.minutes.notes),
          chords: Math.round(summary.minutes.chords),
          held: summary.notesHeard,
        })}
      </p>
    </>
  );
}
