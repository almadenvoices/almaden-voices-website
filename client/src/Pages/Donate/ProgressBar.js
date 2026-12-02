import React, { useEffect, useState } from "react";
import s from "./Donate.module.css";

const dollars = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/**
 * Progress toward the campaign goal. Renders nothing while `raised` is 0:
 * an empty bar is worse than no bar.
 *
 * The fill grows from empty on load. For anyone who has asked for reduced
 * motion it simply appears at its final width (the CSS transition is
 * switched off too, as a second guard).
 */
export default function ProgressBar({ raised, goal }) {
    const pct = goal > 0 ? Math.min(100, (raised / goal) * 100) : 0;
    const reduce =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const [width, setWidth] = useState(reduce ? pct : 0);

    useEffect(() => {
        if (reduce) {
            setWidth(pct);
            return undefined;
        }
        // Two frames so the browser paints the empty bar before it grows.
        let inner;
        const outer = requestAnimationFrame(() => {
            inner = requestAnimationFrame(() => setWidth(pct));
        });
        return () => {
            cancelAnimationFrame(outer);
            cancelAnimationFrame(inner);
        };
    }, [pct, reduce]);

    if (!(raised > 0)) return null;

    const reached = raised >= goal;
    const text = reached
        ? `${dollars(raised)} raised. We reached our ${dollars(goal)} goal.`
        : `${dollars(raised)} raised of our ${dollars(goal)} goal`;

    return (
        <div className={s.progress}>
            <p className={s.progressText}>
                <strong>{dollars(raised)}</strong>
                {reached ? ` raised. We reached our ${dollars(goal)} goal.` : ` raised of our ${dollars(goal)} goal`}
            </p>
            <div
                className={s.progressTrack}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={goal}
                aria-valuenow={Math.min(raised, goal)}
                aria-valuetext={text}
            >
                <div className={s.progressFill} style={{ width: `${width}%` }} />
            </div>
        </div>
    );
}
