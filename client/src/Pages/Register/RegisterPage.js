import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import EventIcon from "@mui/icons-material/Event";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import s from "./Register.module.css";
import { T, t, Bi, LANG_STORAGE_KEY, DEFAULT_LANG } from "../../i18n/registerText";

/**
 * The Register page sends families to AniSetu. It lists no workshops itself:
 * families search for "Almaden Voices" on anisetu.com and our latest
 * workshops come up there. One-on-one coaching is booked on /coaching.
 */

export default function RegisterPage() {
    const navigate = useNavigate();

    // Display language: "en" | "es" | "both". Remembered between visits.
    const [lang, setLang] = useState(() => {
        try {
            return localStorage.getItem(LANG_STORAGE_KEY) || DEFAULT_LANG;
        } catch {
            return DEFAULT_LANG;
        }
    });

    function chooseLang(next) {
        setLang(next);
        try {
            localStorage.setItem(LANG_STORAGE_KEY, next);
        } catch {
            /* Safari private mode blocks writes — the choice just won't persist. */
        }
    }

    // Coaching used to be booked on this page, and old emails and flyers still
    // link to /register#coaching-signup. Send those visitors to /coaching.
    useEffect(() => {
        if (window.location.hash === "#coaching-signup") {
            navigate("/coaching", { replace: true });
        }
    }, [navigate]);

    return (
        <div className={s.page}>
            <section className={s.hero}>
                <div className="container">
                    <div className={s.heroBadgeWrap}>
                        <div className={s.heroBadge}>
                            <EventIcon fontSize="small" /> <Bi entry={T.heroBadge} lang={lang} />
                        </div>
                    </div>
                    <h1 className={s.heroTitle}><Bi entry={T.heroTitle} lang={lang} block /></h1>
                    <p className={s.heroSub}><Bi entry={T.heroSub} lang={lang} block /></p>
                </div>
            </section>

            <div className="container">
                <div className={s.langBar}>
                    <span className={s.langLabel}>{t(T.langLabel, lang)}:</span>
                    <div className={s.langGroup} role="group" aria-label={t(T.langLabel, lang)}>
                        {[
                            { key: "en", label: "English" },
                            { key: "es", label: "Español" },
                            { key: "both", label: "Both / Ambos" },
                        ].map(opt => (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => chooseLang(opt.key)}
                                aria-pressed={lang === opt.key}
                                className={`${s.langBtn} ${lang === opt.key ? s.langBtnActive : ""}`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className={s.listing}>
                    <section className={s.how} aria-labelledby="how-title">
                        <h2 id="how-title"><Bi entry={T.howTitle} lang={lang} /></h2>
                        <p><Bi entry={T.howBody} lang={lang} block /></p>
                        <p className={s.searchTip}><Bi entry={T.searchTip} lang={lang} block /></p>
                        <a className={s.registerBtn} href="https://www.anisetu.com" target="_blank" rel="noopener noreferrer">
                            {t(T.goBtn, lang)} <OpenInNewIcon fontSize="small" aria-hidden="true" />
                            <span className={s.visuallyHidden}>{t(T.newTab, lang)}</span>
                        </a>
                        <p className={`${s.policyLine} ${s.policyAfterBtn}`}>
                            {t(T.policyPrefix, lang)}{" "}
                            <a className={s.link} href="/docs/privacy-policy.html" target="_blank" rel="noopener noreferrer">{t(T.privacyPolicy, lang)}</a>{" "}
                            {t(T.and, lang)}{" "}
                            <a className={s.link} href="/docs/terms-of-service.html" target="_blank" rel="noopener noreferrer">{t(T.termsOfService, lang)}</a>.
                        </p>
                    </section>

                    <p className={s.coachingNote}>
                        {t(T.coachingPrefix, lang)}{" "}
                        <Link className={s.link} to="/coaching">{t(T.coachingLink, lang)}</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
