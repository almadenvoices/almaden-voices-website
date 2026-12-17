import React, { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import confetti from "canvas-confetti";
import usePageMeta from "../../hooks/usePageMeta";
import s from "./ThankYou.module.css";
import ShareBlock from "./ShareBlock";

/**
 * Where the donate page sends someone after PayPal reports their payment
 * COMPLETED. It only renders when it was reached that way (router state set
 * by DonatePage), so a typed or shared URL goes to /donate instead of
 * thanking someone for a payment that never happened.
 */
export default function ThankYouPage() {
    usePageMeta("Thank you", "Thank you for supporting Almaden Voices.");
    const { state } = useLocation();
    const donated = Boolean(state?.donated);

    // One burst of confetti, about three seconds, then it settles. Skipped
    // entirely for anyone who has asked for reduced motion.
    useEffect(() => {
        if (!donated) return undefined;
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reduce) return undefined;

        confetti({
            particleCount: 160,
            spread: 100,
            startVelocity: 45,
            ticks: 180, // ~3 seconds at 60fps
            origin: { y: 0.55 },
            colors: ["#1E3A5F", "#FBBF24", "#EDF4FF", "#10203A", "#FEF3C7"],
            disableForReducedMotion: true,
        });
        return () => confetti.reset();
    }, [donated]);

    if (!donated) return <Navigate to="/donate" replace />;

    const firstName = (state.firstName || "").trim();
    const email = (state.email || "").trim();

    return (
        <div className={s.page}>
            <div className={s.inner}>
                <h1 className={s.title}>
                    Thank you{firstName ? `, ${firstName}` : ""}.
                </h1>
                <p className={s.lede}>
                    Your gift goes toward renting community rooms, so we can bring free or low
                    cost public speaking workshops to families who live further away.
                </p>

                <div className={s.receipt}>
                    <h2 className={s.h2}>Your receipt is on its way</h2>
                    <p>
                        We&apos;ve emailed a tax receipt to{" "}
                        {email ? <strong>{email}</strong> : "the email on your PayPal account"}.
                        It has our EIN, 39-4978818, so keep it for your taxes. If it
                        hasn&apos;t arrived in a few minutes, check your spam folder or write
                        to{" "}
                        <a href="mailto:almadenvoices@gmail.com" className={s.textLink}>
                            almadenvoices@gmail.com
                        </a>.
                    </p>
                </div>

                <p className={s.match}>
                    Does your employer match donations? Many Bay Area companies do. Send
                    them your receipt and your gift could count twice.
                </p>

                <ShareBlock />

                <Link to="/" className={s.homeLink}>Back to the home page</Link>
            </div>
        </div>
    );
}
