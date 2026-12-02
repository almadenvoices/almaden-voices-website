import React, { useEffect, useRef, useState } from "react";
import s from "./ThankYou.module.css";

// Evergreen on purpose: no goal, no deadline. This page outlives the
// Giving Tuesday campaign and shouldn't need an expiry date of its own.
const MESSAGE =
    "I just donated to Almaden Voices, a student-run nonprofit in San José that teaches free public speaking workshops to kids. They've taught 350+ students and have never charged a family. almadenvoices.org/donate";

const canShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

/**
 * Low-key "pass it on" block for the thank-you page.
 *
 * Where the browser has a share sheet (phones, mostly) the button opens it,
 * so people can send it by Messages, WhatsApp, email and so on. Elsewhere it
 * copies the message and link, says "Copied" for two seconds, and if the
 * clipboard refuses, selects the message and asks them to copy it by hand.
 */
export default function ShareBlock() {
    const [shareable] = useState(canShare);
    const [status, setStatus] = useState("idle"); // idle | copied | failed
    const boxRef = useRef(null);
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const selectMessage = () => {
        const el = boxRef.current;
        if (!el || !window.getSelection) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    };

    const copy = async () => {
        try {
            if (!navigator.clipboard?.writeText) throw new Error("Clipboard not available");
            await navigator.clipboard.writeText(MESSAGE);
            setStatus("copied");
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setStatus("idle"), 2000);
        } catch (err) {
            console.warn("Copy failed:", err);
            setStatus("failed");
            selectMessage();
        }
    };

    const onClick = async () => {
        if (shareable) {
            try {
                await navigator.share({ text: MESSAGE });
                return;
            } catch (err) {
                // They closed the share sheet: nothing to do.
                if (err?.name === "AbortError") return;
                // Share sheet broke for some other reason: copy instead.
            }
        }
        copy();
    };

    const label = status === "copied"
        ? "Copied"
        : shareable ? "Share this message and link" : "Copy message and link";

    return (
        <section className={s.share} aria-labelledby="share-title">
            <h2 id="share-title" className={s.shareTitle}>
                Know someone who&apos;d want to help? Pass this on.
            </h2>
            <p ref={boxRef} className={`${s.message} ${status === "failed" ? s.messageSelectable : ""}`}>
                {MESSAGE}
            </p>
            <button
                type="button"
                className={`${s.shareButton} ${status === "copied" ? s.shareButtonDone : ""}`}
                onClick={onClick}
            >
                {label}
            </button>
            <p className={s.shareNote} role="status" aria-live="polite">
                {status === "copied" && "Message and link copied. Paste it wherever you like."}
                {status === "failed" && "Your browser didn't let us copy it. The message is selected above: copy it with Ctrl+C (Cmd+C on a Mac), or press and hold it on a phone."}
            </p>
        </section>
    );
}
